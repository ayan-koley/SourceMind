import cors from 'cors';
import express from 'express';
import { loadEnv } from './config/env.js';
import { closeClients, prisma, redis } from './config/clients.js';
import { closeQueue } from './services/queue.service.js';
import { indexWorker } from './workers/index.worker.js';
import indexRoutes from './routes/index.routes.js';
import notebookRoutes from './routes/notebook.routes.js';
import queryRoutes from './routes/query.routes.js';
import { errorMiddleware } from './middleware/error.middleware.js';
import { toNodeHandler } from "better-auth/node"
import { auth } from './utils/auth.js';

const app = express();
const env = loadEnv();

app.use(cors({
  origin: ['http://localhost:5173', 'https://sourcemind.ayankoley.me'],
  credentials: true,
}));
app.all("/api/auth/{*any}", toNodeHandler(auth)); // better-auth routes
app.use(express.json({ limit: '10mb' }));


app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'sourcemind-server' }));
app.use('/api/notebooks', notebookRoutes);
app.use('/api/index', indexRoutes);
app.use('/api/query', queryRoutes);

// Register error handling after routes so it can format errors passed through Express.
app.use(errorMiddleware);


// On shutdown, close the HTTP server, indexing worker, queue, and clients cleanly.
const isMain = process.argv[1]?.endsWith('app.ts') || process.argv[1]?.endsWith('app.js');
if (isMain) {
  const server = app.listen(env.PORT, () => console.log(`SourceMind server running on http://localhost:${env.PORT}`));
  const shutdown = async () => {
    server.close();
    await Promise.allSettled([indexWorker.close(), closeQueue(), closeClients()]);
    process.exit(0);
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}


export default app;
