export interface ErrorLogContext {
  /** Known handler or job name; takes priority over the name read from the stack trace. */
  handlerName?: string | null;
  /** Route or job label, such as `POST /auth/login`. */
  endpoint?: string | null;
  /** HTTP status sent to the client, omitted outside a request. */
  statusCode?: number | null;
  /** Account that triggered the error, when logged in. */
  accountId?: string | null;
  /** Data that caused the error; sensitive fields are redacted before saving. */
  payload?: Record<string, unknown>;
  /** Text placed before the error message, such as `Cron campaign commit failed`. */
  messagePrefix?: string;
}

export interface StackFrame {
  functionName: string | null;
  filePath: string;
  line: number;
}

export interface ErrorTrace {
  handlerName: string | null;
  functionName: string | null;
  callChain: string[];
  sourceLocation: string | null;
}
