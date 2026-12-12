/**
 * Custom operational error carrying an HTTP status code
 * so services can signal clean client errors (400, 401, 403, 404, 409).
 */
export class AppError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.name = 'AppError';
    Object.setPrototypeOf(this, AppError.prototype);
  }
}
