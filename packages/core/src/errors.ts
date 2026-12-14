/** Errors with a stable code; the API maps them to one consistent JSON shape. */
export class DilError extends Error {
  code: string;
  status: number;
  details?: unknown;
  constructor(code: string, message: string, status = 400, details?: unknown) {
    super(message);
    this.code = code;
    this.status = status;
    this.details = details;
  }
}
export const notFound = (what: string, id: string) => new DilError('not_found', `${what} ${id} was not found`, 404);
export const badRequest = (message: string, details?: unknown) => new DilError('bad_request', message, 400, details);
export const conflict = (message: string, details?: unknown) => new DilError('conflict', message, 409, details);
export const forbidden = (message = 'This action needs a key with more access') => new DilError('forbidden', message, 403);
