import { Elysia, t } from 'elysia';
import { jwt } from '@elysiajs/jwt';
import { DB } from './db';

// Helper to check auth (JWT)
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

// Generate a random key: osati_live_[prefix]_[secret]
const generateApiKey = () => {
  const prefix = Math.random().toString(36).substring(2, 10);
  const secret = Buffer.from(globalThis.crypto.getRandomValues(new Uint8Array(24))).toString('base64url');
  const key = `osati_live_${prefix}_${secret}`;
  return { key, prefix, secret };
};

export const apiKeys = new Elysia({ prefix: '/api-keys' })
  .use(jwt({
    name: 'jwt',
    secret: process.env.JWT_SECRET || 'dev_secret_do_not_use_in_prod'
  }))
  .get('/', async (context) => {
    const { jwt, headers, set } = context;
    const user = await checkAuth(jwt, headers, set);
    if (!user) {
        set.status = 401;
        return { error: 'Unauthorized' };
    }

    return DB.query(`
      SELECT id, name, prefix, status, created_at, last_used_at 
      FROM api_keys 
      WHERE user_id = $userId 
      ORDER BY created_at DESC
    `).all({ $userId: user.id });
  }, {
    detail: { description: "List all API keys for the current user" }
  })
  .post('/', async (context) => {
    const { jwt, headers, body, set } = context;
    const user = await checkAuth(jwt, headers, set);
    if (!user) {
        set.status = 401;
        return { error: 'Unauthorized' };
    }
    
    const { name } = body;
    const { key, prefix, secret } = generateApiKey();
    const keyHash = await Bun.password.hash(secret);

    try {
      DB.query(`
        INSERT INTO api_keys (user_id, key_hash, prefix, name, status) 
        VALUES ($userId, $keyHash, $prefix, $name, 'active')
      `).run({ 
        $userId: user.id, 
        $keyHash: keyHash, 
        $prefix: prefix, 
        $name: name || 'Default Key' 
      });
      
      // Return the full key only once
      return { key, name: name || 'Default Key' };
    } catch (e) {
      set.status = 500;
      return { error: 'Failed to create API key' };
    }
  }, {
    body: t.Object({
      name: t.Optional(t.String({ description: 'A friendly name for the API key' }))
    }),
    detail: { description: 'Create a new API key' }
  })
  .delete('/:id', async (context) => {
    const { jwt, headers, params, set } = context;
    const user = await checkAuth(jwt, headers, set);
    if (!user) {
        set.status = 401;
        return { error: 'Unauthorized' };
    }
    const { id } = params;

    DB.query(`DELETE FROM api_keys WHERE id = $id AND user_id = $userId`)
      .run({ $id: id, $userId: user.id });
    
    return { success: true };
  }, {
    params: t.Object({ id: t.Numeric({ description: 'The ID of the API key to delete' }) }),
    detail: { description: 'Permanently delete an API key' }
  })
  .post('/:id/revoke', async (context) => {
    const { jwt, headers, params, set } = context;
    const user = await checkAuth(jwt, headers, set);
    if (!user) {
        set.status = 401;
        return { error: 'Unauthorized' };
    }
    const { id } = params;

    DB.query(`UPDATE api_keys SET status = 'revoked' WHERE id = $id AND user_id = $userId`)
      .run({ $id: id, $userId: user.id });
    
    return { success: true };
  }, {
    params: t.Object({ id: t.Numeric({ description: 'The ID of the API key to revoke' }) }),
    detail: { description: 'Revoke an API key without deleting it' }
  });
