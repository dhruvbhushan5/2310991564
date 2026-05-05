import http from "node:http";
import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { attachWebSocketServer } from "./realtime/websocketServer.js";
import { createLogger } from "./shared/logger.js";

const logger = createLogger({ level: env.LOG_LEVEL });
const app = createApp({ logger });
const server = http.createServer(app);

attachWebSocketServer({ server, logger });

server.listen(env.PORT, () => {
  logger.info("server.started", {
    port: env.PORT,
    environment: env.NODE_ENV
  });
});
