import type { AppServer } from "../types";

const ADMIN_TOKEN = process.env.ADMIN_TOKEN ?? "admin-secret";

export function registerAdminHandlers(io: AppServer): void {
  const admin = io.of("/admin");

  admin.use((socket, next) => {
    const token: unknown = socket.handshake.auth.token;

    if (typeof token !== "string" || token.trim() === "") {
      return next(new Error("Le token animateur est obligatoire."));
    }

    if (token !== ADMIN_TOKEN) {
      return next(new Error("Token animateur invalide."));
    }

    next();
  });

  admin.on("connection", (socket) => {
    console.log(`Admin connected (${socket.id})`);

    socket.on("disconnect", (reason) => {
      console.log(`Admin disconnected (${reason})`);
    });
  });
}
