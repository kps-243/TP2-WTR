import { isPseudoTaken, participants } from "../store";
import type { AppServer } from "../types";

export function registerParticipantHandlers(io: AppServer): void {
  io.use((socket, next) => {
    const pseudo: unknown = socket.handshake.auth.pseudo;

    if (typeof pseudo !== "string") {
      return next(new Error("Le pseudo est obligatoire."));
    }

    const trimmedPseudo = pseudo.trim();

    if (trimmedPseudo === "") {
      return next(new Error("Le pseudo ne peut pas être vide."));
    }

    if (isPseudoTaken(trimmedPseudo)) {
      return next(new Error(`Le pseudo « ${trimmedPseudo} » est déjà utilisé.`));
    }

    socket.data.pseudo = trimmedPseudo;
    next();
  });

  io.on("connection", (socket) => {
    const { pseudo } = socket.data;
    participants.set(socket.id, { pseudo, room: null });
    console.log(`${pseudo} connected (${socket.id})`);

    socket.on("disconnect", (reason) => {
      participants.delete(socket.id);
      console.log(`${pseudo} disconnected (${reason})`);
    });
  });
}
