import { AIError } from 'firebase/ai';

/** ErrorCode is the stable code Ede records for a failed or degraded call. */
export type ErrorCode =
  | 'NANO_NOT_READY'
  | 'NANO_LANGUAGE_REFUSED'
  | 'PARSE_FAILED'
  | 'CLOUD_RATE_LIMITED'
  | 'APP_CHECK_FAILED'
  | 'NETWORK'
  | 'PRIVATE_MODE_EGRESS'
  | 'EGRESS_DURING_DEVICE_RUN'
  | 'ABORTED'
  | 'UNKNOWN';

/**
 * mapError classifies an error thrown by a Firebase AI Logic call. The SDK
 * reports HTTP failures as AIError `fetch-error` with the status in
 * customErrorData, and on-device failures either as AIError codes or as
 * the Prompt API's own DOMExceptions passed through unchanged.
 */
export function mapError(error: unknown): ErrorCode {
  if (error instanceof DOMException) {
    if (error.name === 'NotSupportedError') return 'NANO_LANGUAGE_REFUSED';
    if (error.name === 'AbortError') return 'ABORTED';
    return 'UNKNOWN';
  }
  if (error instanceof AIError) {
    const status = error.customErrorData?.status;
    if (status === 429 || error.message.includes('RESOURCE_EXHAUSTED')) return 'CLOUD_RATE_LIMITED';
    if (/app ?check/i.test(error.message)) return 'APP_CHECK_FAILED';
    if (error.code === 'api-not-enabled' && error.message.includes('LanguageModel')) {
      return 'NANO_NOT_READY';
    }
    if (error.code === 'unsupported' && error.message.includes('ONLY_ON_DEVICE')) {
      return 'NANO_NOT_READY';
    }
    if (error.code === 'fetch-error' && status === undefined) return 'NETWORK';
    return 'UNKNOWN';
  }
  if (error instanceof TypeError && /fetch|network/i.test(error.message)) return 'NETWORK';
  if (error instanceof Error && /app ?check/i.test(error.message)) return 'APP_CHECK_FAILED';
  return 'UNKNOWN';
}

const INFRASTRUCTURE_ERRORS: ReadonlySet<ErrorCode> = new Set(['CLOUD_RATE_LIMITED', 'NETWORK']);

/**
 * isInfrastructureError reports failures that say nothing about the model's
 * answer, such as a rate limit or a dropped connection. Measurement retries
 * them and never scores them as misses.
 */
export function isInfrastructureError(code: string): boolean {
  return INFRASTRUCTURE_ERRORS.has(code as ErrorCode);
}
