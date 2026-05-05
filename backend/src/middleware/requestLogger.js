import { nanoid } from "nanoid";

export function requestLogger(logger) {
  return function attachRequestLogger(req, res, next) {
    const requestId = req.header("X-Request-Id") || nanoid();
    const startedAt = process.hrtime.bigint();

    req.requestId = requestId;
    req.log = {
      debug: (event, context = {}) => logger.debug(event, { requestId, ...context }),
      info: (event, context = {}) => logger.info(event, { requestId, ...context }),
      warn: (event, context = {}) => logger.warn(event, { requestId, ...context }),
      error: (event, context = {}) => logger.error(event, { requestId, ...context })
    };

    res.setHeader("X-Request-Id", requestId);
    req.log.info("http.request.started", {
      method: req.method,
      path: req.originalUrl,
      studentId: req.header("X-Student-Id")
    });

    res.on("finish", () => {
      const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
      const event = res.statusCode >= 500 ? "http.request.failed" : "http.request.completed";

      req.log.info(event, {
        method: req.method,
        path: req.originalUrl,
        statusCode: res.statusCode,
        durationMs: Number(durationMs.toFixed(2))
      });
    });

    next();
  };
}
