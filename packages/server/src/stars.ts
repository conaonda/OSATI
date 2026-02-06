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

export const stars = new Elysia({ prefix: '/stars' })
  .use(jwt({
    name: 'jwt',
    secret: process.env.JWT_SECRET || 'dev_secret_do_not_use_in_prod'
  }))
  .get('/', async ({ jwt, headers, set }) => {
    const user = await checkAuth(jwt, headers, set);
    if (!user) return { error: 'Unauthorized' };

    // Return list of starred image IDs
    const stars = DB.query(`SELECT image_id FROM stars WHERE user_id = $userId`)
      .all({ $userId: user.id });
    
    return stars.map((s: any) => s.image_id);
  })
  .post('/toggle', async ({ body, jwt, headers, set }) => {
    const user = await checkAuth(jwt, headers, set);
    if (!user) return { error: 'Unauthorized' };
    const { image_id } = body;

    const existing = DB.query(`SELECT * FROM stars WHERE user_id = $userId AND image_id = $imgId`)
      .get({ $userId: user.id, $imgId: image_id });

    if (existing) {
      DB.query(`DELETE FROM stars WHERE user_id = $userId AND image_id = $imgId`)
        .run({ $userId: user.id, $imgId: image_id });
      return { starred: false };
    } else {
      DB.query(`INSERT INTO stars (user_id, image_id) VALUES ($userId, $imgId)`)
        .run({ $userId: user.id, $imgId: image_id });
      return { starred: true };
    }
  }, {
    body: t.Object({
      image_id: t.Numeric()
    })
  });
