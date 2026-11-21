/** Error codes raised by DAWAMI's database functions and passed through to the UI. */
export const APP_ERROR_CODES = [
  "FORBIDDEN",
  "SELF_ACTION",
  "OWNER_PROTECTED",
  "INVALID_CODE",
  "ALREADY_MEMBER",
  "REQUEST_REJECTED",
  "JOB_TITLE_EXISTS",
  "JOB_TITLE_IN_USE",
  "EMPLOYEE_NUMBER_TAKEN",
  "INVALID_TRANSITION",
  "NOT_PENDING",
  "INVALID_JOB_TITLE",
  "INVALID_STATUS",
  "ALREADY_CHECKED_IN",
  "ATTENDANCE_DONE_TODAY",
  "ALREADY_CHECKED_OUT",
  "NOT_CHECKED_IN",
  "INVALID_LOCATION",
  "LOCATION_INACCURATE",
  "NO_WORK_LOCATION",
  "OUTSIDE_WORK_AREA",
  "INVALID_WORK_LOCATION",
] as const;

export type AppErrorCode = (typeof APP_ERROR_CODES)[number];

export function isAppErrorCode(value: string): value is AppErrorCode {
  return (APP_ERROR_CODES as readonly string[]).includes(value);
}

/** Server side: turn a database error into a safe, known error (never the raw message). */
export function appError(error: { message?: string } | null | undefined, fallback: string): Error {
  const code = error?.message?.trim() ?? "";
  return new Error(isAppErrorCode(code) ? code : fallback);
}

/** Client side: localized message for an error thrown by a server function. */
export function errorMessage(
  err: unknown,
  t: { errors: Record<AppErrorCode, string>; common: { genericError: string } },
): string {
  const code = err instanceof Error ? err.message : "";
  return isAppErrorCode(code) ? t.errors[code] : t.common.genericError;
}
