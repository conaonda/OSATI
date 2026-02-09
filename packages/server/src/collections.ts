import { Elysia, t } from 'elysia';
import { jwt } from '@elysiajs/jwt';
import { DB } from './db';
import { apiKeyAuth } from './middleware/apiKey';

// Helper to check auth (Unified JWT + API Key)
const checkAuth = async (context: any) => {
  const { jwt, headers, query, user } = context;
  
  if (user) return user;

  const authHeader = headers['authorization'];
  if (!authHeader?.startsWith('Bearer ')) {
    if (query?.token) {
        return await jwt.verify(query.token);
    }
    return null;
  }
  const token = authHeader.slice(7);
  return await jwt.verify(token);
};

export const collections = new Elysia({ prefix: '/collections' })
  .use(jwt({
    name: 'jwt',
    secret: process.env.JWT_SECRET || 'dev_secret_do_not_use_in_prod'
  }))
  .use(apiKeyAuth)
  .get('/', async (context) => {
    const { set } = context;
    const user = await checkAuth(context);
    if (!user) {
        set.status = 401;
        return { error: 'Unauthorized' };
    }

    return DB.query(`
      SELECT * FROM collections 
      WHERE user_id = $userId 
      ORDER BY created_at DESC
    `).all({ $userId: user.id });
  }, {
    detail: { description: "Get current user's collections" }
  })
  .post('/', async (context) => {
    const { body, set } = context;
    const user = await checkAuth(context);
    if (!user) {
        set.status = 401;
        return { error: 'Unauthorized' };
    }
    const { name, is_public } = body;

    try {
      DB.query(`
        INSERT INTO collections (user_id, name, is_public) 
        VALUES ($userId, $name, $isPublic)
      `).run({ $userId: user.id, $name: name, $isPublic: is_public ? 1 : 0 });
      return { success: true };
    } catch (e) {
      set.status = 500;
      return { error: 'Failed to create collection' };
    }
  }, {
    body: t.Object({
      name: t.String({ description: 'Collection name' }),
      is_public: t.Optional(t.Boolean({ description: 'Whether the collection is public' }))
    }),
    detail: { description: 'Create a new collection' }
  })
  .delete('/:id', async (context) => {
    const { params, set } = context;
    const user = await checkAuth(context);
    if (!user) {
        set.status = 401;
        return { error: 'Unauthorized' };
    }
    const { id } = params;

    DB.query(`DELETE FROM collections WHERE id = $id AND user_id = $userId`)
      .run({ $id: id, $userId: user.id });
    
    return { success: true };
  }, {
    params: t.Object({ id: t.Numeric({ description: 'Collection ID' }) }),
    detail: { description: 'Delete a collection' }
  })
  .patch('/:id', async (context) => {
    const { params, body, set } = context;
    const user = await checkAuth(context);
    if (!user) {
        set.status = 401;
        return { error: 'Unauthorized' };
    }
    const { id } = params;
    const { is_public, name } = body;

    // Verify ownership and Update
    try {
      // Check if exists and owned
      const existing = DB.query('SELECT * FROM collections WHERE id = $id AND user_id = $userId').get({ $id: id, $userId: user.id });
      if (!existing) {
        set.status = 404;
        return { error: 'Collection not found' };
      }

      // Dynamic update query
      const updates = [];
      const paramsObj: any = { $id: id, $userId: user.id };

      if (is_public !== undefined) {
        updates.push(`is_public = $isPublic`);
        paramsObj.$isPublic = is_public ? 1 : 0;
      }
      if (name !== undefined) {
        updates.push(`name = $name`);
        paramsObj.$name = name;
      }

      if (updates.length > 0) {
        DB.query(`UPDATE collections SET ${updates.join(', ')} WHERE id = $id AND user_id = $userId`)
          .run(paramsObj);
      }
      
      return { success: true };
    } catch (e) {
      set.status = 500;
      return { error: 'Failed to update collection' };
    }
  }, {
    body: t.Object({
      is_public: t.Optional(t.Boolean({ description: 'Update public visibility' })),
      name: t.Optional(t.String({ description: 'Update collection name' }))
    }),
    params: t.Object({ id: t.Numeric({ description: 'Collection ID' }) }),
    detail: { description: 'Update collection details' }
  })
  .get('/:id', async (context) => {
    const { params, set } = context;
    const { id } = params;
    const collection = DB.query('SELECT * FROM collections WHERE id = $id').get({ $id: id }) as any;

    if (!collection) {
      set.status = 404;
      return { error: 'Collection not found' };
    }

    // Check visibility
    let isAuthorized = false;
    if (collection.is_public) {
      isAuthorized = true;
    } else {
      const user = await checkAuth(context);
      if (user && user.id === collection.user_id) {
        isAuthorized = true;
      }
    }

    if (!isAuthorized) {
      set.status = 403;
      return { error: 'Forbidden' };
    }

    return collection;
  }, {
    params: t.Object({ id: t.Numeric({ description: 'Collection ID' }) }),
    detail: { description: 'Get a single collection by ID' }
  })
  .post('/:id/items', async (context) => {
    const { params, body, set } = context;
    const user = await checkAuth(context);
    if (!user) {
        set.status = 401;
        return { error: 'Unauthorized' };
    }
    const { id } = params;
    const { image_id } = body;

    // Verify ownership
    const collection = DB.query('SELECT * FROM collections WHERE id = $id AND user_id = $userId')
      .get({ $id: id, $userId: user.id });
    
    if (!collection) {
      set.status = 404;
      return { error: 'Collection not found' };
    }

    try {
      DB.query(`INSERT INTO collection_items (collection_id, image_id) VALUES ($colId, $imgId)`)
        .run({ $colId: id, $imgId: image_id });
      return { success: true };
    } catch (e) {
      // Ignore duplicate inserts
      return { success: true };
    }
  }, {
    body: t.Object({
      image_id: t.Numeric({ description: 'ID of the image to add' })
    }),
    params: t.Object({ id: t.Numeric({ description: 'Collection ID' }) }),
    detail: { description: 'Add an image to a collection' }
  })
  .get('/:id/items', async (context) => {
    const { params, set, query } = context;
    const { id } = params;
    const { q, source, max_cloud_cover, start_date, end_date } = query as any;

    const collection = DB.query('SELECT * FROM collections WHERE id = $id').get({ $id: id }) as any;

    if (!collection) {
      set.status = 404;
      return { error: 'Collection not found' };
    }

    // Check visibility
    let isAuthorized = false;
    if (collection.is_public) {
      isAuthorized = true;
    } else {
      const user = await checkAuth(context);
      if (user && user.id === collection.user_id) {
        isAuthorized = true;
      }
    }

    if (!isAuthorized) {
      set.status = 403;
      return { error: 'Forbidden' };
    }

    let sql = `
      SELECT i.* FROM images i
      JOIN collection_items ci ON i.id = ci.image_id
      WHERE ci.collection_id = $colId
    `;
    const paramsObj: any = { $colId: id };

    if (q) {
      sql += ` AND i.title LIKE $q`;
      paramsObj.$q = `%${q}%`;
    }

    // Advanced filters (same logic as images.ts)
    if (start_date) {
      sql += ` AND json_extract(i.metadata, '$.datetime') >= $startDate`;
      paramsObj.$startDate = start_date;
    }
    if (end_date) {
      sql += ` AND json_extract(i.metadata, '$.datetime') <= $endDate`;
      paramsObj.$endDate = end_date + 'T23:59:59Z';
    }
    if (max_cloud_cover !== undefined && max_cloud_cover !== '') {
      sql += ` AND (
        json_extract(i.metadata, '$.cloudCover') IS NULL 
        OR CAST(json_extract(i.metadata, '$.cloudCover') AS REAL) <= $maxCloudCover
      )`;
      paramsObj.$maxCloudCover = Number(max_cloud_cover);
    }
    if (source) {
      const sources = source.split(',').map((s: string) => s.trim()).filter((s: string) => s);
      if (sources.length > 0) {
        const placeholders = sources.map((_: any, i: number) => `$source${i}`).join(',');
        sql += ` AND json_extract(i.metadata, '$.sourceId') IN (${placeholders})`;
        sources.forEach((s: string, i: number) => {
          paramsObj[`$source${i}`] = s;
        });
      }
    }

    return DB.query(sql).all(paramsObj);
  }, {
    params: t.Object({ id: t.Numeric({ description: 'Collection ID' }) }),
    query: t.Object({
        q: t.Optional(t.String({ description: 'Search term for image title' })),
        source: t.Optional(t.String({ description: 'Comma-separated source IDs' })),
        max_cloud_cover: t.Optional(t.Numeric({ description: 'Maximum cloud cover percentage' })),
        start_date: t.Optional(t.String({ description: 'Start date (ISO 8601)' })),
        end_date: t.Optional(t.String({ description: 'End date (ISO 8601)' }))
    }),
    detail: { description: 'Get all images within a collection with filtering' }
  })
  // GET /collections/:id/export - 컬렉션 일괄 내보내기 (GeoJSON/CSV)
  .get('/:id/export', async (context) => {
    const { params, set, query } = context;
    const { id } = params;
    const format = (query as any).format || 'geojson';

    const collection = DB.query('SELECT * FROM collections WHERE id = $id').get({ $id: id }) as any;

    if (!collection) {
      set.status = 404;
      return { error: 'Collection not found' };
    }

    // Check visibility
    let isAuthorized = false;
    if (collection.is_public) {
      isAuthorized = true;
    } else {
      const user = await checkAuth(context);
      if (user && user.id === collection.user_id) {
        isAuthorized = true;
      }
    }

    if (!isAuthorized) {
      set.status = 403;
      return { error: 'Forbidden' };
    }

    // Fetch all items in collection
    const items = DB.query(`
      SELECT i.* FROM images i
      JOIN collection_items ci ON i.id = ci.image_id
      WHERE ci.collection_id = $colId
    `).all({ $colId: id }) as any[];

    if (format === 'csv') {
      // CSV format
      const headers_csv = 'id,title,source,datetime,cloud_cover,bbox,thumbnail_url,asset_url';
      const rows = items.map((image: any) => {
        const metadata = typeof image.metadata === 'string' 
          ? JSON.parse(image.metadata) 
          : (image.metadata || {});
        const bbox = metadata.bbox ? JSON.stringify(metadata.bbox) : '';
        return [
          image.id,
          `"${(image.title || '').replace(/"/g, '""')}"`,
          metadata.sourceId || '',
          metadata.datetime || '',
          metadata.cloudCover ?? '',
          `"${bbox}"`,
          image.thumbnail_url || '',
          image.url
        ].join(',');
      });
      
      set.headers['Content-Type'] = 'text/csv; charset=utf-8';
      set.headers['Content-Disposition'] = `attachment; filename="collection_${id}.csv"`;
      return headers_csv + '\n' + rows.join('\n');
    } else {
      // GeoJSON FeatureCollection format
      const features = items.map((image: any) => {
        const metadata = typeof image.metadata === 'string' 
          ? JSON.parse(image.metadata) 
          : (image.metadata || {});
        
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

        return {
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
      });

      const geojson = {
        type: 'FeatureCollection',
        features: features,
        properties: {
          collection_id: collection.id,
          collection_name: collection.name,
          total_count: items.length,
          exported_at: new Date().toISOString()
        }
      };
      
      set.headers['Content-Type'] = 'application/geo+json; charset=utf-8';
      set.headers['Content-Disposition'] = `attachment; filename="collection_${id}.geojson"`;
      return geojson;
    }
  }, {
    params: t.Object({ id: t.Numeric({ description: 'Collection ID' }) }),
    query: t.Object({ format: t.Optional(t.String({ description: 'Output format: geojson or csv' })) }),
    detail: { description: 'Export all images in a collection' }
  });
