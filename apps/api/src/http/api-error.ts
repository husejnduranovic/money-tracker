import { HttpException } from '@nestjs/common';
import type { ErrorCode } from '@money-tracker/shared';

const statuses: Record<ErrorCode, number> = {
  not_logged_in: 401,
  wrong_origin: 403,
  too_many_requests: 429,
  invalid_input: 400,
  not_found: 404,
  not_allowed: 403,
  other_person: 409,
  already_saved: 409,
  private_space: 409,
  owner_must_transfer: 409,
  last_member: 409,
  name_mismatch: 409,
  invite_invalid: 404,
  text_too_long: 413,
  ai_failed: 422,
  ai_daily_limit: 429,
  ai_unavailable: 503,
  server_error: 500,
};

/** An expected error. The browser gets only its code and turns it into Bosnian text. */
export class ApiError extends HttpException {
  constructor(readonly code: ErrorCode) {
    super({ error: code }, statuses[code]);
  }
}
