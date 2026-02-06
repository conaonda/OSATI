import { Elysia } from 'elysia';
import { cors } from '@elysiajs/cors';
import { swagger } from '@elysiajs/swagger';
import { initDB } from './db';
import { images } from './images';
import { auth } from './auth';
import { collections } from './collections';
import { stars } from './stars';

initDB();

export const app = new Elysia()
  .use(cors())
  .use(swagger())
  .use(auth)
  .use(collections)
  .use(stars)
  .use(images)
  .get('/', () => 'Hello from OSATI Server');

if (import.meta.main) {
  app.listen(3000);
  console.log(`🦊 Elysia is running at ${app.server?.hostname}:${app.server?.port}`);
}

export type App = typeof app;

console.log(`🦊 Elysia is running at ${app.server?.hostname}:${app.server?.port}`);

export type App = typeof app;
