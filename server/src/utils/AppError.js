export class AppError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}
export const badRequest = (m, d) => new AppError(400, m, d);
export const notFound = (m = 'Resource not found') => new AppError(404, m);
export const forbidden = (m = 'Access denied') => new AppError(403, m);
export const conflict = (m) => new AppError(409, m);
