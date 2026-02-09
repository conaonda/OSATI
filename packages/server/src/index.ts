import { Elysia } from 'elysia';
import { cors } from '@elysiajs/cors';
import { swagger } from '@elysiajs/swagger';
import { initDB } from './db';
import { images } from './images';
import { auth } from './auth';
import { apiKeys } from './api_keys';
import { collections } from './collections';
import { annotations } from './annotations';
import { stars } from './stars';
import { stats } from './stats';

initDB();

export const app = new Elysia()
  .use(cors())
  .use(swagger())
  .use(auth)
  .use(apiKeys)
  .use(collections)
  .use(annotations)
  .use(stars)
  .use(images)

  .use(stats)
  .get('/', () => 'Hello from OSATI Server');

// Force listen for testing
app.listen(3000);
console.log(`🦊 Elysia is running at ${app.server?.hostname}:${app.server?.port}`);

export type App = typeof app;
