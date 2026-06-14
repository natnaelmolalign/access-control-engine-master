import express from 'express';
import dotenv from 'dotenv';
import usersRouter from './routes/users';
import rolesRouter from './routes/roles';
import permissionsRouter from './routes/permissions';
import resourcesRouter from './routes/resources';
import policiesRouter from './routes/policies';
import evaluateRouter from './routes/evaluate';
import explainRouter from './routes/explain';
import auditRouter from './routes/audit';
import snapshotsRouter from './routes/snapshots';
import constraintsRouter from './routes/constraints';
import { errorHandler } from './middleware/errorHandler';

dotenv.config();

export function createApp(): express.Application {
  const app = express();
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/users', usersRouter);
  app.use('/api/roles', rolesRouter);
  app.use('/api/permissions', permissionsRouter);
  app.use('/api/resources', resourcesRouter);
  app.use('/api/policies', policiesRouter);
  app.use('/api/evaluate', evaluateRouter);
  app.use('/api/explain', explainRouter);
  app.use('/api/audit', auditRouter);
  app.use('/api/snapshots', snapshotsRouter);
  app.use('/api/constraints', constraintsRouter);

  app.use(errorHandler);
  return app;
}

if (require.main === module) {
  const port = Number(process.env.PORT ?? 3000);
  createApp().listen(port, () => {
    // eslint-disable-next-line no-console
    console.log(`access-control-engine listening on ${port}`);
  });
}
