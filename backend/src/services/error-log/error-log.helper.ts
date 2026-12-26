import type { Request } from 'express';
import {
  MAX_PAYLOAD_DEPTH,
  REDACTED_VALUE,
  SENSITIVE_EXACT_KEYS,
  SENSITIVE_KEY_FRAGMENTS,
  TRUNCATED_VALUE,
} from './error-log.constants.js';
import type { ErrorLogContext, ErrorTrace, StackFrame } from './error-log.types.js';

const STACK_FRAME_PATTERN = /^\s*at (?:async )?(?:(.+?) \()?((?:file:\/\/|[A-Za-z]:|\/).*?):(\d+):\d+\)?$/;
const HANDLER_FILE_PATTERN = /\.handlers\.[jt]s$/;
const PRISMA_VALIDATION_ERROR_NAME = 'PrismaClientValidationError';

function IsOwnSourceFile(filePath: string): boolean {
  const isExternal = filePath.includes('/node_modules/') || filePath.includes('/generated/');
  const isOwnFile = !isExternal && /\/(src|dist)\//.test(filePath);
  return isOwnFile;
}

function ParseStackFrame(line: string): StackFrame | null {
  const match = STACK_FRAME_PATTERN.exec(line);
  if (!match) {
    return null;
  }

  const [, rawName, rawPath, rawLine] = match;
  const filePath = rawPath.replaceAll('\\', '/');
  if (!IsOwnSourceFile(filePath)) {
    return null;
  }

  const isAnonymous = !rawName || rawName.includes('<anonymous>');
  const functionName = isAnonymous ? null : rawName;
  const frame: StackFrame = { functionName, filePath, line: Number(rawLine) };
  return frame;
}

export function ParseErrorStack(
  stack: string | undefined,
  knownHandlerName?: string | null,
): ErrorTrace {
  const frames = (stack ?? '')
    .split('\n')
    .map((line) => ParseStackFrame(line))
    .filter((frame) => frame !== null);

  const outermostFirst = [...frames].reverse();

  const stackHandlerFrame = outermostFirst.find(
    (frame) => frame.functionName !== null && HANDLER_FILE_PATTERN.test(frame.filePath),
  );
  const handlerName = knownHandlerName ?? stackHandlerFrame?.functionName ?? null;

  const handlerIndex = outermostFirst.findIndex(
    (frame) => handlerName !== null && frame.functionName === handlerName,
  );
  const chainFrames = outermostFirst.slice(Math.max(handlerIndex, 0));
  const callChain = chainFrames
    .map((frame) => frame.functionName)
    .filter((name) => name !== null);

  const failingFrame = frames.at(0);
  const fileName = failingFrame?.filePath.split('/').at(-1);
  const sourceLocation = failingFrame ? `${fileName}:${failingFrame.line}` : null;

  const trace: ErrorTrace = {
    handlerName,
    functionName: callChain.at(-1) ?? null,
    callChain,
    sourceLocation,
  };
  return trace;
}

function IsSensitiveKey(key: string): boolean {
  const normalizedKey = key.toLowerCase().replace(/[^a-z0-9]/g, '');
  const isExactMatch = SENSITIVE_EXACT_KEYS.some((sensitiveKey) => sensitiveKey === normalizedKey);
  const hasFragment = SENSITIVE_KEY_FRAGMENTS.some((fragment) => normalizedKey.includes(fragment));
  return isExactMatch || hasFragment;
}

export function RedactSensitiveFields(value: unknown, depth = 0): unknown {
  if (typeof value === 'bigint') {
    return value.toString();
  }
  if (typeof value === 'function' || typeof value === 'symbol') {
    return undefined;
  }
  if (value === null || typeof value !== 'object') {
    return value;
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString();
  }
  if (depth >= MAX_PAYLOAD_DEPTH) {
    return TRUNCATED_VALUE;
  }
  if (Array.isArray(value)) {
    const redactedItems = value.map((item) => RedactSensitiveFields(item, depth + 1) ?? null);
    return redactedItems;
  }

  const redactedEntries = Object.entries(value).map(([key, entryValue]) => {
    const safeValue = IsSensitiveKey(key)
      ? REDACTED_VALUE
      : RedactSensitiveFields(entryValue, depth + 1);
    return [key, safeValue];
  });
  const redactedObject: unknown = Object.fromEntries(redactedEntries);
  return redactedObject;
}

export function ResolveSafeErrorMessage(error: Error): string {
  if (error.name !== PRISMA_VALIDATION_ERROR_NAME) {
    return error.message.trim();
  }

  const paragraphs = error.message.trim().split(/\n\s*\n/);
  const invocationLine = paragraphs[0].split('\n')[0];
  const explanation = paragraphs.length > 1 ? paragraphs.at(-1) : undefined;
  const safeMessage = explanation ? `${invocationLine}\n${explanation}` : invocationLine;
  return safeMessage;
}

export function ResolveSafeStackTrace(error: Error, safeMessage: string): string | null {
  if (!error.stack) {
    return null;
  }
  if (error.name !== PRISMA_VALIDATION_ERROR_NAME) {
    return error.stack;
  }

  const frameLines = error.stack.split('\n').filter((line) => /^\s+at .+:\d+:\d+\)?$/.test(line));
  const safeStack = [`${error.name}: ${safeMessage}`, ...frameLines].join('\n');
  return safeStack;
}

export function ExtractErrorCode(error: Error): string | null {
  const candidates: unknown[] = [error, error.cause];
  
  for (const candidate of candidates) {
    if (typeof candidate === 'object' && candidate !== null && 'code' in candidate) {
      const { code } = candidate;
      if (typeof code === 'string' && code !== '') {
        return code;
      }
    }
  }

  return null;
}

function ResolveRouteHandlerName(req: Request): string | null {
  const route = req.route as { stack?: { name?: string }[] } | undefined;
  const layerName = route?.stack?.at(-1)?.name;
  const isNamed = Boolean(layerName) && layerName !== '<anonymous>';
  return isNamed ? (layerName ?? null) : null;
}

export function BuildRequestErrorContext(req: Request, statusCode: number): ErrorLogContext {
  const [path] = (req.originalUrl || req.url || '').split('?');
  const handlerName = ResolveRouteHandlerName(req);

  const context: ErrorLogContext = {
    handlerName,
    endpoint: `${req.method} ${path}`,
    statusCode,
    accountId: req.account?.sub ?? null,
    payload: { params: req.params, query: req.query, body: req.body, ip: req.ip },
  };

  return context;
}
