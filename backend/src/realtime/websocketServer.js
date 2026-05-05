import { WebSocketServer } from "ws";

export function attachWebSocketServer({ server, logger }) {
  const websocketServer = new WebSocketServer({ server, path: "/realtime" });

  websocketServer.on("connection", (socket, request) => {
    const url = new URL(request.url, "http://localhost");
    const studentId = url.searchParams.get("student_id");

    logger.info("notification.realtime.connected", { studentId });

    socket.send(
      JSON.stringify({
        event: "connection.ready",
        data: {
          student_id: studentId,
          connected_at: new Date().toISOString()
        }
      })
    );

    socket.on("error", (error) => {
      logger.error("notification.realtime.error", { studentId, message: error.message });
    });

    socket.on("close", () => {
      logger.info("notification.realtime.disconnected", { studentId });
    });
  });

  return websocketServer;
}
