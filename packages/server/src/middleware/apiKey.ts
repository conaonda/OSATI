import { Elysia } from 'elysia';
import { DB } from '../db';

export const apiKeyAuth = new Elysia()
  .derive(async ({ headers, set }) => {
    const apiKey = headers['x-api-key'];
    if (!apiKey) return { user: null };

    // Format: osati_live_[prefix]_[secret]
    const parts = apiKey.split('_');
    if (parts.length !== 4 || parts[0] !== 'osati' || parts[1] !== 'live') {
      // Don't set status 401 yet, maybe JWT will be used
      return { user: null };
    }

    const prefix = parts[2];
    const secret = parts[3];

    const keyRecord: any = DB.query(`
      SELECT a.*, u.id as user_id, u.email, u.name
      FROM api_keys a
      JOIN users u ON a.user_id = u.id
      WHERE a.prefix = $prefix AND a.status = 'active'
    `).get({ $prefix: prefix });

    if (!keyRecord) {
      set.status = 401;
      throw new Error('Invalid or revoked API Key');
    }

    const isMatch = await Bun.password.verify(secret, keyRecord.key_hash);
    if (!isMatch) {
      set.status = 401;
      throw new Error('Invalid API Key');
    }

    // Update last used at (background)
    setTimeout(() => {
      try {
        DB.query(`UPDATE api_keys SET last_used_at = CURRENT_TIMESTAMP WHERE id = $id`)
          .run({ $id: keyRecord.id });
      } catch (e) {
        console.error('Failed to update last_used_at:', e);
      }
    }, 0);

    return {
      user: {
        id: keyRecord.user_id,
        email: keyRecord.email,
        name: keyRecord.name
      }
    };
  });
