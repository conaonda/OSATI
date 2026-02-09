import { Elysia, t } from 'elysia';
import { jwt } from '@elysiajs/jwt';
import { DB } from './db';
import { apiKeyAuth } from './middleware/apiKey';

async function fetchRegionInfo(lon: number, lat: number) {
  try {
    // Nominatim Reverse Geocoding
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=5`, {
      headers: { 'User-Agent': 'OSATI-App/0.11' }
    });
    if (!res.ok) return null;
    const data: any = await res.json();
    return data.address ? 
      (data.address.country || data.address.state || data.address.region || data.display_name) : 
      data.display_name;
  } catch (e) {
    console.error('Reverse Geocoding failed:', e);
    return null;
  }
}

// Helper to check auth (Unified JWT + API Key)
const checkAuth = async (context: any) => {
  const { jwt, headers, query, user } = context;
  
  // 1. Check if user is already provided by apiKeyAuth middleware
  if (user) return user;

  // 2. Check JWT
  let token = '';
  const authHeader = headers['authorization'];
  
  if (authHeader?.startsWith('Bearer ')) {
    token = authHeader.slice(7);
  } else if (query?.token) {
    token = query.token;
  }

  if (!token) return null;
  
  return await jwt.verify(token);
};

/**
 * Identify series_id based on metadata (e.g. Sentinel-2 MGRS tile)
 */
export function computeSeriesId(metadata: any): string | null {
  if (!metadata) return null;

  // Sentinel-2 MGRS Tile
  const mgrs = metadata['s2:mgrs_tile'] || 
               (metadata['mgrs:utm_zone'] && metadata['mgrs:latitude_band'] && metadata['mgrs:grid_square'] ? 
                `${metadata['mgrs:utm_zone']}${metadata['mgrs:latitude_band']}${metadata['mgrs:grid_square']}` : null);
  if (mgrs) return `mgrs:${mgrs}`;

  // Landsat Path/Row
  if (metadata['landsat:wrs_path'] && metadata['landsat:wrs_row']) {
    return `wrs:${metadata['landsat:wrs_path']}_${metadata['landsat:wrs_row']}`;
  }

  return null;
}

export const images = new Elysia({ prefix: '/images' })
  .use(jwt({
    name: 'jwt',
    secret: process.env.JWT_SECRET || 'dev_secret_do_not_use_in_prod'
  }))
  .use(apiKeyAuth)
  // POST /images/rebuild-series - 전체 이미지의 series_id 재계산
  .post('/rebuild-series', async (context) => {
    const { set } = context;
    const user = await checkAuth(context);
    // Only allow for authenticated users (simple check for now)
    if (!user) {
      set.status = 401;
      return { error: 'Unauthorized' };
    }

    const images = DB.query("SELECT id, metadata FROM images").all() as any[];
    let count = 0;
    
    for (const image of images) {
      let metadata = typeof image.metadata === 'string' ? JSON.parse(image.metadata) : image.metadata;
      const seriesId = computeSeriesId(metadata);
      
      // Task 3.3: Also rebuild region info if missing
      let regionUpdated = false;
      if (metadata && metadata.bbox && !metadata.region) {
        const [minLon, minLat, maxLon, maxLat] = metadata.bbox;
        const centerLon = (minLon + maxLon) / 2;
        const centerLat = (minLat + maxLat) / 2;
        
        const region = await fetchRegionInfo(centerLon, centerLat);
        if (region) {
            metadata = { ...metadata, region };
            regionUpdated = true;
        }
        // Small delay to respect Nominatim rate limit
        await new Promise(resolve => setTimeout(resolve, 1000));
      }

      if (seriesId || regionUpdated) {
        DB.query("UPDATE images SET series_id = $seriesId, metadata = $metadata WHERE id = $id").run({
          $seriesId: seriesId || image.series_id,
          $metadata: JSON.stringify(metadata),
          $id: image.id
        });
        count++;
      }
    }
    
    return { success: true, updated: count };
  }, {
    query: t.Object({
      token: t.Optional(t.String())
    })
  })

  // GET /images/sources - 사용 가능한 데이터 소스 목록

  .get('/sources', () => {
    const sources = DB.query(`
      SELECT DISTINCT 
        json_extract(metadata, '$.sourceId') as id,
        json_extract(metadata, '$.sourceName') as name,
        json_extract(metadata, '$.dataType') as dataType,
        json_extract(metadata, '$.platform') as platform
      FROM images 
      WHERE metadata IS NOT NULL
        AND json_extract(metadata, '$.sourceId') IS NOT NULL
      ORDER BY json_extract(metadata, '$.sourceName')
    `).all();
    return sources;
  }, {
    detail: {
      description: 'Get list of unique satellite data sources available in the database'
    }
  })

  // GET /images/downloads - 로그인한 사용자의 다운로드 이력 조회
  .get('/downloads', async (context) => {
    const { set } = context;
    const user = await checkAuth(context);
    if (!user) {
      set.status = 401;
      return { error: 'Unauthorized' };
    }

    const history = DB.query(`
      SELECT h.id, h.downloaded_at, i.title, i.thumbnail_url, i.url
      FROM download_history h
      JOIN images i ON h.image_id = i.id
      WHERE h.user_id = $userId
      ORDER BY h.downloaded_at DESC
    `).all({ $userId: user.id });

    return history;
  }, {
    query: t.Object({
      token: t.Optional(t.String({ description: 'Authentication token (alternative to Authorization header)' }))
    }),
    detail: {
      description: "Get current user's download history"
    }
  })
  
  // GET /images - 이미지 목록 조회 (필터링, 정렬 지원)
  .get('/', ({ query }) => {
    const limit = Number(query.limit) || 20;
    const offset = Number(query.offset) || 0;
    const startDate = query.start_date;
    const endDate = query.end_date;
    const maxCloudCover = query.max_cloud_cover !== undefined ? Number(query.max_cloud_cover) : undefined;
    const source = query.source;
    const seriesId = query.series_id;
    const includeInvalid = query.include_invalid === 'true';
    const sortBy = query.sort_by || 'created_at';
    const sortOrder = query.sort_order || 'desc';
    const bbox = query.bbox; // minLon,minLat,maxLon,maxLat
    const point = query.point; // lon,lat
    
    // 동적 SQL 쿼리 구성
    let sql = `SELECT * FROM images WHERE 1=1`;
    const params: Record<string, any> = {};

    // 유효한 이미지만 조회 (관리자 제외)
    if (!includeInvalid) {
      sql += ` AND is_valid = 1`;
    }

    
    // 날짜 범위 필터
    if (startDate) {
      sql += ` AND json_extract(metadata, '$.datetime') >= $start_date`;
      params.$start_date = startDate;
    }
    if (endDate) {
      // 종료일은 해당 날짜의 끝까지 포함
      sql += ` AND json_extract(metadata, '$.datetime') <= $end_date`;
      params.$end_date = endDate + 'T23:59:59Z';
    }
    
    // 구름량 필터 (광학 이미지에만 적용)
    if (maxCloudCover !== undefined) {
      sql += ` AND (
        json_extract(metadata, '$.cloudCover') IS NULL 
        OR CAST(json_extract(metadata, '$.cloudCover') AS REAL) <= $max_cloud_cover
      )`;
      params.$max_cloud_cover = maxCloudCover;
    }
    
    // 데이터 소스 필터 (콤마로 구분된 여러 소스 지원)
    if (source) {
      const sources = source.split(',').map(s => s.trim()).filter(s => s);
      if (sources.length > 0) {
        const placeholders = sources.map((_, i) => `$source${i}`).join(',');
        sql += ` AND json_extract(metadata, '$.sourceId') IN (${placeholders})`;
        sources.forEach((s, i) => {
          params[`$source${i}`] = s;
      });
      }
    }
    
    // 시리즈 필터
    if (seriesId) {
      sql += ` AND series_id = $series_id`;
      params.$series_id = seriesId;
    }

    // 공간 쿼리: Point (lon,lat)
    if (point) {
      const [lon, lat] = point.split(',').map(Number);
      if (!isNaN(lon) && !isNaN(lat)) {
        sql += ` AND CAST(json_extract(metadata, '$.bbox[0]') AS REAL) <= $lon 
                 AND CAST(json_extract(metadata, '$.bbox[2]') AS REAL) >= $lon 
                 AND CAST(json_extract(metadata, '$.bbox[1]') AS REAL) <= $lat 
                 AND CAST(json_extract(metadata, '$.bbox[3]') AS REAL) >= $lat`;
        params.$lon = lon;
        params.$lat = lat;
      }
    }

    // 공간 쿼리: BBOX (minLon,minLat,maxLon,maxLat)
    if (bbox) {
      const [minLon, minLat, maxLon, maxLat] = bbox.split(',').map(Number);
      if (![minLon, minLat, maxLon, maxLat].some(isNaN)) {
        // Intersection check
        sql += ` AND NOT (
          CAST(json_extract(metadata, '$.bbox[2]') AS REAL) < $minLon OR 
          CAST(json_extract(metadata, '$.bbox[0]') AS REAL) > $maxLon OR 
          CAST(json_extract(metadata, '$.bbox[3]') AS REAL) < $minLat OR 
          CAST(json_extract(metadata, '$.bbox[1]') AS REAL) > $maxLat
        )`;
        params.$minLon = minLon;
        params.$minLat = minLat;
        params.$maxLon = maxLon;
        params.$maxLat = maxLat;
      }
    }
    
    // 정렬
    const validSortFields = ['datetime', 'cloudCover', 'created_at'];
    const safeSortBy = validSortFields.includes(sortBy) ? sortBy : 'created_at';
    const safeSortOrder = sortOrder.toLowerCase() === 'asc' ? 'ASC' : 'DESC';
    
    if (safeSortBy === 'datetime') {
      sql += ` ORDER BY json_extract(metadata, '$.datetime') ${safeSortOrder}`;
    } else if (safeSortBy === 'cloudCover') {
      sql += ` ORDER BY CAST(json_extract(metadata, '$.cloudCover') AS REAL) ${safeSortOrder}`;
    } else {
      sql += ` ORDER BY created_at ${safeSortOrder}`;
    }
    
    // 페이지네이션
    sql += ` LIMIT $limit OFFSET $offset`;
    params.$limit = limit;
    params.$offset = offset;
    
    return DB.query(sql).all(params);
  }, {
    query: t.Object({
      limit: t.Optional(t.Numeric({ description: 'Number of items to return (default: 20)' })),
      offset: t.Optional(t.Numeric({ description: 'Offset for pagination' })),
      start_date: t.Optional(t.String({ description: 'Start date (ISO 8601)' })),
      end_date: t.Optional(t.String({ description: 'End date (ISO 8601)' })),
      max_cloud_cover: t.Optional(t.Numeric({ description: 'Maximum cloud cover percentage (0-100)' })),
      source: t.Optional(t.String({ description: 'Comma-separated source IDs' })),
      series_id: t.Optional(t.String({ description: 'Filter by series ID' })),
      include_invalid: t.Optional(t.String({ description: 'Include invalid/flagged images' })),
      sort_by: t.Optional(t.String({ description: 'Sort field: datetime, cloudCover, created_at' })),
      sort_order: t.Optional(t.String({ description: 'Sort order: asc, desc' })),
      bbox: t.Optional(t.String({ description: 'Bounding box filter: minLon,minLat,maxLon,maxLat' })),
      point: t.Optional(t.String({ description: 'Point search: lon,lat' }))
    }),
    detail: {
      description: 'Search and filter satellite images'
    }
  })

  
  // GET /images/:id - 개별 이미지 조회
  .get('/:id', ({ params, set }) => {
    const image = DB.query('SELECT * FROM images WHERE id = $id').get({ $id: params.id }) as any;
    if (!image) {
      set.status = 404;
      return { error: 'Image not found' };
    }
    return image;
  }, {
    params: t.Object({ id: t.Numeric({ description: 'Image ID' }) }),
    detail: {
      description: 'Get detailed metadata for a specific image'
    }
  })

  // GET /images/:id/download - GeoTIFF 다운로드 (리다이렉트)
  .get('/:id/download', async (context) => {
    const { params, set, redirect } = context;
    const image = DB.query('SELECT * FROM images WHERE id = $id').get({ $id: params.id }) as any;
    if (!image) {
      set.status = 404;
      return { error: 'Image not found' };
    }

    // 기록 다운로드 이력 (최근 10초 내 중복 기록 방지 - Transactional check)
    const user = await checkAuth(context);
    if (user) {
      try {
        DB.transaction(() => {
          const recent = DB.query(`
            SELECT id FROM download_history 
            WHERE user_id = $userId AND image_id = $imageId 
            AND downloaded_at > datetime('now', '-10 seconds')
          `).get({ $userId: user.id, $imageId: params.id });

          if (!recent) {
            DB.query(`
              INSERT INTO download_history (user_id, image_id) 
              VALUES ($userId, $imageId)
            `).run({ $userId: user.id, $imageId: params.id });
          }
        })();
      } catch (error) {
        console.error('Failed to record export history:', error);
      }
    }

    // 원본 COG URL로 리다이렉트
    return redirect(image.url);
  }, {
    params: t.Object({ id: t.Numeric({ description: 'Image ID' }) }),
    query: t.Object({
      token: t.Optional(t.String({ description: 'Authentication token' }))
    }),
    detail: {
      description: 'Redirect to the original GeoTIFF/COG file and record download history'
    }
  })

  // GET /images/:id/export - 메타데이터 내보내기 (GeoJSON/CSV)
  .get('/:id/export', async (context) => {
    const { params, query, set } = context;
    const format = query.format || 'geojson';
    const image = DB.query('SELECT * FROM images WHERE id = $id').get({ $id: params.id }) as any;
    
    if (!image) {
      set.status = 404;
      return { error: 'Image not found' };
    }

    // 기록 다운로드 이력 (최근 10초 내 중복 기록 방지 - Atomic check)
    const user = await checkAuth(context);
    if (user) {
      try {
        DB.query(`
          INSERT INTO download_history (user_id, image_id)
          SELECT $userId, $imageId
          WHERE NOT EXISTS (
            SELECT 1 FROM download_history 
            WHERE user_id = $userId AND image_id = $imageId 
            AND downloaded_at > datetime('now', '-10 seconds')
          )
        `).run({ $userId: user.id, $imageId: params.id });
      } catch (error) {
        console.error('Failed to record export history:', error);
      }
    }

    // Parse metadata if string
    const metadata = typeof image.metadata === 'string' 
      ? JSON.parse(image.metadata) 
      : (image.metadata || {});

    if (format === 'csv') {
      // CSV 형식
      const headers = 'id,title,source,datetime,cloud_cover,bbox,thumbnail_url,asset_url';
      const bbox = metadata.bbox ? JSON.stringify(metadata.bbox) : '';
      const row = [
        image.id,
        `"${(image.title || '').replace(/"/g, '""')}"`,
        metadata.sourceId || '',
        metadata.datetime || '',
        metadata.cloudCover ?? '',
        `"${bbox}"`,
        image.thumbnail_url || '',
        image.url
      ].join(',');
      
      set.headers['Content-Type'] = 'text/csv; charset=utf-8';
      set.headers['Content-Disposition'] = `attachment; filename="image_${image.id}.csv"`;
      return headers + '\n' + row;
    } else {
      // GeoJSON 형식 (기본값)
      const geometry = metadata.geometry || metadata.footprint || (metadata.bbox ? {
        type: 'Polygon',
        coordinates: [[
          [metadata.bbox[0], metadata.bbox[1]],
          [metadata.bbox[2], metadata.bbox[1]],
          [metadata.bbox[2], metadata.bbox[3]],
          [metadata.bbox[0], metadata.bbox[3]],
          [metadata.bbox[0], metadata.bbox[1]]
        ]]
      } : null);

      const geojson = {
        type: 'Feature',
        geometry: geometry,
        properties: {
          id: image.id,
          title: image.title,
          source: metadata.sourceId,
          sourceName: metadata.sourceName,
          datetime: metadata.datetime,
          cloud_cover: metadata.cloudCover,
          platform: metadata.platform,
          thumbnail_url: image.thumbnail_url,
          asset_url: image.url
        }
      };
      
      set.headers['Content-Type'] = 'application/geo+json; charset=utf-8';
      set.headers['Content-Disposition'] = `attachment; filename="image_${image.id}.geojson"`;
      return geojson;
    }
  }, {
    params: t.Object({ id: t.Numeric({ description: 'Image ID' }) }),
    query: t.Object({ 
      format: t.Optional(t.String({ description: 'Output format: geojson (default) or csv' })),
      token: t.Optional(t.String({ description: 'Authentication token' }))
    }),
    detail: {
      description: 'Export image metadata as GeoJSON or CSV'
    }
  })

  // POST /images - 이미지 추가
  .post('/', async ({ body, set }) => {
    const { url, type, title, metadata: inputMetadata, thumbnail_url } = body;
    let metadata = inputMetadata;
    
    // Validation
    try {
      const response = await fetch(url, { method: 'HEAD' });
      if (!response.ok) {
        set.status = 400;
        return { error: 'URL is not reachable' };
      }
    } catch (e) {
      set.status = 400;
      return { error: 'Invalid URL' };
    }

    try {
      // 1. Compute Series ID
      const seriesId = computeSeriesId(metadata);
      
      // 2. Task 3.3: Reverse Geocoding (if bbox present and region missing)
      if (metadata && metadata.bbox && !metadata.region) {
        const [minLon, minLat, maxLon, maxLat] = metadata.bbox;
        const centerLon = (minLon + maxLon) / 2;
        const centerLat = (minLat + maxLat) / 2;
        
        const region = await fetchRegionInfo(centerLon, centerLat);
        if (region) {
            metadata = { ...metadata, region };
        }
      }

      DB.query(`
        INSERT INTO images (url, type, title, metadata, thumbnail_url, series_id) 
        VALUES ($url, $type, $title, $metadata, $thumbnail_url, $series_id)
      `).run({ 
        $url: url, 
        $type: type, 
        $title: title || 'Untitled',
        $metadata: metadata ? JSON.stringify(metadata) : null,
        $thumbnail_url: thumbnail_url || null,
        $series_id: seriesId
      });
      
      return { success: true };
    } catch (e: any) {
      if (e.message.includes('UNIQUE constraint failed')) {
        set.status = 409;
        return { error: 'Image already exists' };
      }
      throw e;
    }
  }, {
    body: t.Object({
      url: t.String({ description: 'Public URL of the satellite image' }),
      type: t.Union([t.Literal('cog'), t.Literal('stac')], { description: 'Type of asset (cog or stac)' }),
      title: t.Optional(t.String({ description: 'Title of the image' })),
      metadata: t.Optional(t.Any({ description: 'STAC-compliant metadata object' })),
      thumbnail_url: t.Optional(t.String({ description: 'URL of the thumbnail' }))
    }),
    detail: {
      description: 'Manually add a new satellite image to the database'
    }
  });
