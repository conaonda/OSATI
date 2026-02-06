import { Elysia, t } from 'elysia';
import { DB } from './db';

export const images = new Elysia({ prefix: '/images' })
  .get('/', ({ query }) => {
    const limit = Number(query.limit) || 20;
    const offset = Number(query.offset) || 0;
    
    return DB.query(`
      SELECT * FROM images 
      ORDER BY created_at DESC 
      LIMIT $limit OFFSET $offset
    `).all({ $limit: limit, $offset: offset });
  }, {
    query: t.Object({
      limit: t.Optional(t.Numeric()),
      offset: t.Optional(t.Numeric())
    })
  })
    .post('/', async ({ body, set }) => {
    const { url, type, title, metadata } = body;
    
    // Validation
    try {
      const response = await fetch(url, { method: 'HEAD' });
      if (!response.ok) {
        set.status = 400;
        return { error: 'URL is not reachable' };
      }
      
      // Basic Content-Type check
      const contentType = response.headers.get('content-type');
      if (type === 'cog' && !contentType?.includes('image')) {
        // COGs might report octet-stream, so we're lenient, but good to warn
      }
    } catch (e) {
      set.status = 400;
      return { error: 'Invalid URL' };
    }

    try {
      DB.query(`
        INSERT INTO images (url, type, title, metadata) 
        VALUES ($url, $type, $title, $metadata)
      `).run({ 
        $url: url, 
        $type: type, 
        $title: title || 'Untitled',
        $metadata: metadata ? JSON.stringify(metadata) : null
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
      url: t.String(),
      type: t.Union([t.Literal('cog'), t.Literal('stac')]),
      title: t.Optional(t.String()),
      metadata: t.Optional(t.Any())
    })
  });
