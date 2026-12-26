import { setTimeout as Delay } from 'node:timers/promises';
import {
  CRASH_ENDPOINT_PREFIX,
  CRASH_LOG_TIMEOUT_MS,
  ERROR_STACK_TRACE_LIMIT,
} from './error-log.constants.js';
import { RecordError } from './error-log.service.js';

async function HandleCrash(err: unknown, origin: string): Promise<void> {
  const crashContext = { endpoint: `${CRASH_ENDPOINT_PREFIX} ${origin}` };

  const recording = RecordError(err, crashContext);

  const timeout = Delay(CRASH_LOG_TIMEOUT_MS);
  
  await Promise.race([recording, timeout]);

  process.exit(1);
}

export function RegisterCrashListener(): void {
  Error.stackTraceLimit = ERROR_STACK_TRACE_LIMIT;

  process.on('uncaughtException', (err, origin) => {
    void HandleCrash(err, origin);
  });
}
