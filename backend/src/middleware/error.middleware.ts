import type { ErrorRequestHandler } from 'express';
import { BuildRequestErrorContext, RecordError } from '../services/error-log/index.js';
import { SendError } from '../utils/api-response.js';

export const ErrorHandler: ErrorRequestHandler = async (err, req, res, _next) => {
  const status = typeof err?.status === 'number' ? err.status : 500;
  
  const rawMessage = err instanceof Error ? err.message : 'Internal Server Error';

  const clientMessage =
    status >= 500 && process.env.NODE_ENV === 'production'
      ? 'Internal Server Error'
      : rawMessage;

  if (status >= 500) {
    const errorContext = BuildRequestErrorContext(req, status);
    await RecordError(err, errorContext);
  }

  SendError(res, clientMessage, status);
};
