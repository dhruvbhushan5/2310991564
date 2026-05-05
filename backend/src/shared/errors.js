export class AppError extends Error {
  constructor(message, statusCode = 500, code = "INTERNAL_ERROR", details = undefined) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function toErrorResponse(error) {
  const statusCode = error.statusCode ?? 500;

  return {
    statusCode,
    body: {
      error: {
        code: error.code ?? "INTERNAL_ERROR",
        message: statusCode >= 500 ? "Unexpected server error" : error.message,
        details: error.details
      }
    }
  };
}
