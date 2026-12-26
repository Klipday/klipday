import { RegisterCrashListener } from './services/error-log/index.js';
import { CreateApp } from './app.js';
import {
  StartAutomatedCronScheduler,
  StopAutomatedCronScheduler,
} from './features/cron/cron.engine.js';

RegisterCrashListener();

const port = Number(process.env.PORT ?? 3000);

const app = CreateApp();

const server = app.listen(port, () => {
  StartAutomatedCronScheduler();
});

const Shutdown = () => {
  StopAutomatedCronScheduler();
  server.close(() => {
    process.exit(0);
  });
};

process.on('SIGTERM', Shutdown);
process.on('SIGINT', Shutdown);

