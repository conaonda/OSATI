import { Elysia, t } from 'elysia';
import { jwt } from '@elysiajs/jwt';
import 'jose';
import { DB } from './db';
import { randomUUID } from 'crypto';

export const auth = new Elysia()
  .use(jwt({
    name: 'jwt',
    secret: process.env.JWT_SECRET || 'dev_secret_do_not_use_in_prod'
  }))
  .group('/auth', app => app
    .post('/register', async ({ body, jwt, set }) => {
      const { email, password, name, country, language } = body;
      
      const existing = DB.query('SELECT * FROM users WHERE email = ?').get(email);
      if (existing) {
        set.status = 400;
        return { error: 'User already exists' };
      }

      const hashedPassword = await Bun.password.hash(password);
      const id = randomUUID();
      
      DB.run(
        'INSERT INTO users (id, email, password, name, country, language, provider) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [id, email, hashedPassword, name, country, language, 'local']
      );

      const token = await jwt.sign({ id, email, name, country, language });
      return { token, user: { id, email, name, country, language } };
    }, {
      body: t.Object({
        email: t.String(),
        password: t.String(),
        name: t.String(),
        country: t.String(),
        language: t.String()
      })
    })
    .post('/login', async ({ body, jwt, set }) => {
      const { email, password } = body;
      const user: any = DB.query('SELECT * FROM users WHERE email = ?').get(email);
      
      if (!user) {
        set.status = 401;
        return { error: 'Invalid credentials' };
      }

      const isMatch = await Bun.password.verify(password, user.password);
      if (!isMatch) {
        set.status = 401;
        return { error: 'Invalid credentials' };
      }

      const token = await jwt.sign({
        id: user.id,
        email: user.email,
        name: user.name
      });
      
      return { token, user: { id: user.id, email: user.email, name: user.name } };
    }, {
      body: t.Object({
        email: t.String(),
        password: t.String()
      })
    })
    .get('/me', async ({ jwt, headers, set }) => {
        const authHeader = headers['authorization'];
        if (!authHeader?.startsWith('Bearer ')) {
            set.status = 401;
            return { error: 'Unauthorized' };
        }
        const token = authHeader.slice(7);
        const payload = await jwt.verify(token);
        if (!payload) {
            set.status = 401;
            return { error: 'Invalid token' };
        }
        return { user: payload };
    })
  );
