import { Elysia } from 'elysia';
import { cors } from '@elysiajs/cors';
import { swagger } from '@elysiajs/swagger';
import { rateLimit } from 'elysia-rate-limit';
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
  .use(rateLimit({
    max: 100,
    duration: 60000, // 1 minute
    generator: (req, server) => {
        // Use X-API-KEY or IP
        return req.headers.get('x-api-key') || server?.requestIP(req)?.address || 'unknown';
    }
  }))
  .use(swagger({
    documentation: {
      info: {
        title: 'OSATI API Documentation',
        version: '0.11.0-dev',
        description: 'Open Satellite Imagery (OSATI) Public API'
      },
      components: {
        securitySchemes: {
          ApiKeyAuth: {
            type: 'apiKey',
            name: 'X-API-KEY',
            in: 'header'
          },
          JwtAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT'
          }
        }
      }
    }
  }))
  .use(auth)
  .use(apiKeys)
  .use(collections)
  .use(annotations)
  .use(stars)
  .use(images)

  .use(stats)
  .get('/', () => 'Hello from OSATI Server');

// Force listen for testing
const port = process.env.PORT || 3000;
app.listen(port);
console.log(`🦊 Elysia is running at ${app.server?.hostname}:${app.server?.port}`);

export type App = typeof app;
