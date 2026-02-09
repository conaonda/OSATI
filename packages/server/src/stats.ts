import { Elysia, t } from 'elysia';
import { DB } from './db';

export const stats = new Elysia({ prefix: '/stats' })
  .get('/summary', ({ set }) => {
    // Prevent caching
    set.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate';

    // 1. Total Images - Count only valid images
    const totalImages = (DB.query('SELECT count(*) as count FROM images WHERE is_valid = 1').get() as any).count;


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
      todayCount,
      bySource,
      recentActivity
    };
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

