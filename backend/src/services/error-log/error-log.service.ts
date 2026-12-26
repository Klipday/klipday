import type { Request } from 'express';
import type { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../utils/prisma.js';
import { ScrapeCreatorsApiError } from '../scrape-creators.js';
import {
  BuildRequestErrorContext,
  ExtractErrorCode,
  ParseErrorStack,
  RedactSensitiveFields,
  ResolveSafeErrorMessage,
  ResolveSafeStackTrace,
} from './error-log.helper.js';
import type { ErrorLogContext } from './error-log.types.js';

export async function RecordError(err: unknown, context: ErrorLogContext = {}): Promise<void> {
  try {
    const isError = err instanceof Error;
    const error = isError ? err : new Error(String(err));
    const safeMessage = ResolveSafeErrorMessage(error);
    const stackTrace = isError ? ResolveSafeStackTrace(error, safeMessage) : null;
    const trace = ParseErrorStack(stackTrace ?? undefined, context.handlerName);
    const errorCode = ExtractErrorCode(error);
    const message = context.messagePrefix ? `${context.messagePrefix}: ${safeMessage}` : safeMessage;
    const metadata = RedactSensitiveFields(context.payload ?? {}) as Prisma.InputJsonValue;

    const createErrorLogQuery = {
      data: {
        ...trace,
        endpoint: context.endpoint ?? null,
        errorCode,
        statusCode: context.statusCode ?? null,
        message,
        stackTrace,
        accountId: context.accountId ?? null,
        metadata,
      },
    };

    await prisma.errorLog.create(createErrorLogQuery);
  } catch {}
}

export async function RecordScraperError(
  err: unknown,
  req: Request,
  statusCode: number,
): Promise<void> {
  if (err instanceof ScrapeCreatorsApiError && err.isVideoUnavailable) {
    return;
  }

  const context = BuildRequestErrorContext(req, statusCode);
  await RecordError(err, context);
}
