import { createServer } from "node:http";
import express from "express";
import { Server } from "socket.io";
import { registerAdminHandlers } from "./sockets/admin";
import { registerParticipantHandlers } from "./sockets/participant";
import type { AppServer } from "./types";

const PORT = Number(process.env.PORT ?? 4000);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN ?? "http://localhost:3000";

const app = express();
const httpServer = createServer(app);

const io: AppServer = new Server(httpServer, {
  transports: ["websocket"],
  cors: { origin: CLIENT_ORIGIN },
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

registerParticipantHandlers(io);
registerAdminHandlers(io);

httpServer.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
