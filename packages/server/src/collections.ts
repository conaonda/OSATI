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
  .get('/:id/items', async ({ params, jwt, headers, set }) => {
    const user = await checkAuth(jwt, headers, set);
    if (!user) return { error: 'Unauthorized' };
    const { id } = params;

    return DB.query(`
      SELECT i.* FROM images i
      JOIN collection_items ci ON i.id = ci.image_id
      WHERE ci.collection_id = $colId
    `).all({ $colId: id });
  });
