import { toErrorResponse } from "../shared/errors.js";

export function errorHandler(logger) {
  return function handleError(error, req, res, _next) {
    const { statusCode, body } = toErrorResponse(error);

    const log = req.log ?? logger;
    log.error("http.request.error", {
      statusCode,
      code: body.error.code,
      message: error.message,
      stack: error.stack
    });

    res.status(statusCode).json(body);
  };
}
