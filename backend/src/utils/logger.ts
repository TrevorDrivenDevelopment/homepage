/**
 * Minimal structured logger for Lambda/local dev.
 *
 * - debug/info are suppressed in production to avoid noisy/costly CloudWatch logs and
 *   leaking internal details on every request. The deployed Lambdas get
 *   NODE_ENV=prod (the CDK environment name), so both spellings count.
 * - warn/error always log, since they're needed for production troubleshooting.
 */

const isProduction = ['production', 'prod'].includes(process.env.NODE_ENV ?? '');

/**
 * What to log for a caught error. Logging the error object itself is unsafe for HTTP
 * client errors: an axios error carries its request config, including the `apikey`
 * query parameter.
 */
export function errorSummary(error: unknown): string {
  return error instanceof Error ? `${error.name}: ${error.message}` : String(error);
}

function format(level: string, message: string, meta?: unknown): [string, unknown?] {
  const prefix = `[${level}] ${message}`;
  return meta !== undefined ? [prefix, meta] : [prefix];
}

export const log = {
  debug(message: string, meta?: unknown): void {
    if (isProduction) return;
    console.log(...format('DEBUG', message, meta));
  },
  info(message: string, meta?: unknown): void {
    if (isProduction) return;
    console.log(...format('INFO', message, meta));
  },
  warn(message: string, meta?: unknown): void {
    console.warn(...format('WARN', message, meta));
  },
  error(message: string, meta?: unknown): void {
    console.error(...format('ERROR', message, meta));
  },
};
