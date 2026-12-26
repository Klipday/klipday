export const REDACTED_VALUE = '[REDACTED]';

export const TRUNCATED_VALUE = '[TRUNCATED]';

export const MAX_PAYLOAD_DEPTH = 8;

export const SENSITIVE_KEY_FRAGMENTS = [
  'password',
  'token',
  'secret',
  'authorization',
  'cookie',
  'apikey',
  'phone',
  'whatsapp',
  'accountnumber',
  'accountholder',
  'dateofbirth',
] as const;

export const SENSITIVE_EXACT_KEYS = ['code', 'otp', 'pin'] as const;

export const ERROR_STACK_TRACE_LIMIT = 50;

export const CRASH_LOG_TIMEOUT_MS = 3000;

export const CRASH_ENDPOINT_PREFIX = 'PROCESS';
