import { Elysia, t } from 'elysia';
import { jwt } from '@elysiajs/jwt';
import { DB } from './db';

// Helper to check auth
const checkAuth = async (jwt: any, headers: any, set: any) => {
  const authHeader = headers['authorization'];
  if (!authHeader?.startsWith('Bearer ')) {
    set.status = 401;
    return null;
  }
  const token = authHeader.slice(7);
  const payload = await jwt.verify(token);
  if (!payload) {
    set.status = 401;
    return null;
  }
  return payload;
};

export const collections = new Elysia({ prefix: '/collections' })
  .use(jwt({
    name: 'jwt',
    secret: process.env.JWT_SECRET || 'dev_secret_do_not_use_in_prod'
  }))
  .get('/', async ({ jwt, headers, set }) => {
    const user = await checkAuth(jwt, headers, set);
    if (!user) return { error: 'Unauthorized' };

    return DB.query(`
      SELECT * FROM collections 
      WHERE user_id = $userId 
      ORDER BY created_at DESC
    `).all({ $userId: user.id });
  })
  .post('/', async ({ body, jwt, headers, set }) => {
    const user = await checkAuth(jwt, headers, set);
    if (!user) return { error: 'Unauthorized' };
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
      name: t.String(),
      is_public: t.Optional(t.Boolean())
    })
  })
  .delete('/:id', async ({ params, jwt, headers, set }) => {
    const user = await checkAuth(jwt, headers, set);
    if (!user) return { error: 'Unauthorized' };
    const { id } = params;

    DB.query(`DELETE FROM collections WHERE id = $id AND user_id = $userId`)
      .run({ $id: id, $userId: user.id });
    
    return { success: true };
  })
  .patch('/:id', async ({ params, body, jwt, headers, set }) => {
    const user = await checkAuth(jwt, headers, set);
    if (!user) return { error: 'Unauthorized' };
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
      is_public: t.Optional(t.Boolean()),
      name: t.Optional(t.String())
    })
  })
  .get('/:id', async ({ params, jwt, headers, set }) => {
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
      const user = await checkAuth(jwt, headers, set);
      if (user && user.id === collection.user_id) {
        isAuthorized = true;
      }
    }

    if (!isAuthorized) {
      set.status = 403;
      return { error: 'Forbidden' };
    }

    return collection;
  })
  .post('/:id/items', async ({ params, body, jwt, headers, set }) => {
    const user = await checkAuth(jwt, headers, set);
    if (!user) return { error: 'Unauthorized' };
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
      image_id: t.Numeric()
    })
  })
  .get('/:id/items', async ({ params, jwt, headers, set, query }) => {
    const { id } = params;
    const { q } = query as any;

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
      const user = await checkAuth(jwt, headers, set);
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

    return DB.query(sql).all(paramsObj);
  });
