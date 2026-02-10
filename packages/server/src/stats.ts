import { Elysia, t } from 'elysia';
import { DB } from './db';
import { buildImageFilterQuery, FilterParams } from './utils/query-builder';

export const stats = new Elysia({ prefix: '/stats' })
  .get('/summary', ({ query, set }) => {
    // Prevent caching
    set.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate';

    const startDate = query.start_date;
    const endDate = query.end_date;
    const maxCloudCover = query.max_cloud_cover !== undefined ? Number(query.max_cloud_cover) : undefined;
    const source = query.source;
    const seriesId = query.series_id;
    const includeInvalid = query.include_invalid === 'true';
    const bbox = query.bbox; // minLon,minLat,maxLon,maxLat
    const point = query.point; // lon,lat

    // 1. Total Images - Count only valid images
    const totalDatabaseImages = (DB.query('SELECT count(*) as count FROM images WHERE is_valid = 1').get() as any).count;

    // Build filter parameters
    const filterParams: FilterParams = {
      startDate,
      endDate,
      maxCloudCover,
      includeInvalid,
      seriesId
    };

    if (source) {
      filterParams.sources = source.split(',').map(s => s.trim()).filter(s => s);
    }

    if (point) {
      const [lon, lat] = point.split(',').map(Number);
      if (!isNaN(lon) && !isNaN(lat)) {
        filterParams.point = { lat, lng: lon };
      }
    }

    if (bbox) {
      const parts = bbox.split(',').map(Number);
      if (parts.length === 4 && !parts.some(isNaN)) {
        filterParams.bbox = parts as [number, number, number, number];
      }
    }

    // Build filtered count query using shared logic
    const { whereClause, queryParams } = buildImageFilterQuery(filterParams);
    const sql = `SELECT count(*) as count FROM images WHERE ${whereClause}`;

    const totalImages = (DB.query(sql).get(...queryParams) as any).count;


    // 2. Today's Count
    const todayCountRes = DB.query("SELECT count FROM stats_daily_counts WHERE date = date('now')").get() as any;
    const todayCount = todayCountRes ? todayCountRes.count : 0;

    // 3. By Source
    const bySourceRows = DB.query('SELECT platform, count FROM stats_by_platform').all() as any[];
    const bySource = bySourceRows.reduce((acc, row) => {
      acc[row.platform] = row.count;
      return acc;
    }, {} as Record<string, number>);

    // 4. Recent Activity (Last 30 days)
    const recentActivity = DB.query('SELECT date as timestamp, count FROM stats_daily_counts ORDER BY date DESC LIMIT 30').all();

    return {
      totalImages,
      totalDatabaseImages,
      todayCount,
      bySource,
      recentActivity
    };
  }, {
    query: t.Object({
      start_date: t.Optional(t.String()),
      end_date: t.Optional(t.String()),
      max_cloud_cover: t.Optional(t.Numeric()),
      source: t.Optional(t.String()),
      series_id: t.Optional(t.String()),
      include_invalid: t.Optional(t.String()),
      bbox: t.Optional(t.String()),
      point: t.Optional(t.String())
    })
  })
  .get('/distribution', ({ set }) => {
    // Prevent caching
    set.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate';

    // Optional bbox filter? For now, return all (simplified)
    // We select only geometry and minimal props to save bandwidth
    // Removed LIMIT 2000 to ensure consistency with total count
    const rows = DB.query(`
      SELECT 
        id, 
        json_extract(metadata, '$.geometry') as geometry,
        json_extract(metadata, '$.platform') as platform
      FROM images
      WHERE is_valid = 1
      ORDER BY created_at DESC
    `).all() as any[];

    const features = rows.map(row => {
      let geometry = row.geometry;
      if (typeof geometry === 'string') {
        try { geometry = JSON.parse(geometry); } catch {}
      }
      return {
        type: 'Feature',
        geometry: geometry,
        properties: {
          id: row.id,
          platform: row.platform
        }
      };
    });

    return {
      type: 'FeatureCollection',
      features
    };
  })
  .post('/aoi', ({ body, set }) => {
    const { image_id, geometry } = body;
    
    // In a real system, this would trigger a raster calculation (e.g. via GDAL or Python worker)
    // For v0.10 implementation, we provide a deterministic simulated response
    // based on image_id to allow frontend development.
    
    const image = DB.query('SELECT metadata FROM images WHERE id = $id').get({ $id: image_id }) as any;
    if (!image) {
      set.status = 404;
      return { error: 'Image not found' };
    }

    const metadata = typeof image.metadata === 'string' ? JSON.parse(image.metadata) : image.metadata;
    const baseNdvi = 0.45 + (image_id % 10) / 50;
    
    return {
      ndvi_avg: Number(baseNdvi.toFixed(4)),
      cloud_cover: metadata?.cloudCover || 0,
      area_sqm: 10000 + (image_id * 123) % 5000, // Simulated area
      timestamp: new Date().toISOString()
    };
  }, {
    body: t.Object({
      image_id: t.Numeric(),
      geometry: t.Any()
    })
  });

