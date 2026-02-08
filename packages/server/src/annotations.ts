import { Elysia, t } from 'elysia';
import { jwt } from '@elysiajs/jwt';
import { DB } from './db';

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

export const annotations = new Elysia({ prefix: '/annotations' })
  .use(jwt({
    name: 'jwt',
    secret: process.env.JWT_SECRET || 'dev_secret_do_not_use_in_prod'
  }))
  .get('/', async ({ jwt, headers, set }) => {
    const user = await checkAuth(jwt, headers, set);
    if (!user) return { error: 'Unauthorized' };

    const results = DB.query(`
      SELECT * FROM annotations 
      WHERE user_id = $userId 
      ORDER BY created_at DESC
    `).all({ $userId: user.id }) as any[];

    // Parse JSON strings back to objects
    return results.map(row => ({
      ...row,
      geometry: JSON.parse(row.geometry),
      properties: JSON.parse(row.properties)
    }));
  })
  .post('/', async ({ body, jwt, headers, set }) => {
    const user = await checkAuth(jwt, headers, set);
    if (!user) return { error: 'Unauthorized' };
    const { geometry, properties } = body;

    try {
      DB.query(`
        INSERT INTO annotations (user_id, geometry, properties) 
        VALUES ($userId, $geometry, $properties)
      `).run({ 
        $userId: user.id, 
        $geometry: JSON.stringify(geometry), 
        $properties: JSON.stringify(properties || {}) 
      });
      return { success: true };
    } catch (e) {
      console.error('Failed to create annotation:', e);
      set.status = 500;
      return { error: 'Failed to create annotation' };
    }
  }, {
    body: t.Object({
      geometry: t.Any(),
      properties: t.Optional(t.Any())
    })
  })
  .put('/:id', async ({ params, body, jwt, headers, set }) => {
    const user = await checkAuth(jwt, headers, set);
    if (!user) return { error: 'Unauthorized' };
    const { id } = params;
    const { properties } = body;

    try {
      DB.query(`
        UPDATE annotations 
        SET properties = $properties, updated_at = CURRENT_TIMESTAMP
        WHERE id = $id AND user_id = $userId
      `).run({ 
        $id: id,
        $userId: user.id, 
        $properties: JSON.stringify(properties || {}) 
      });
      return { success: true };
    } catch (e) {
      console.error('Failed to update annotation:', e);
      set.status = 500;
      return { error: 'Failed to update annotation' };
    }
  }, {
    body: t.Object({
      properties: t.Any()
    })
  })
  .delete('/:id', async ({ params, jwt, headers, set }) => {
    const user = await checkAuth(jwt, headers, set);
    if (!user) return { error: 'Unauthorized' };
    const { id } = params;

    DB.query(`DELETE FROM annotations WHERE id = $id AND user_id = $userId`)
      .run({ $id: id, $userId: user.id });
    
    return { success: true };
  });
