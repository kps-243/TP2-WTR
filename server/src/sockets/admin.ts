import { createPoll, getOpenPoll, getOpenPolls, getPollState, ROOMS } from "../store";
import type { AppServer, PollInput } from "../types";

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

    socket.emit("rooms:list", ROOMS);

    for (const poll of getOpenPolls()) {
      socket.emit("poll:state", getPollState(poll));
    }

    socket.on("poll:open", (data, callback) => {
      const error = validatePollInput(data);

      if (error !== null) {
        return callback({ ok: false, error });
      }

      const poll = createPoll(
        data.room,
        data.question.trim(),
        data.choices.map((choice) => choice.trim()),
      );
      callback({ ok: true, poll });

      const state = getPollState(poll);
      io.to(poll.room).emit("poll:state", state);
      admin.emit("poll:state", state);
      console.log(`Poll #${poll.id} opened in ${poll.room}: ${poll.question}`);
    });

    socket.on("poll:close", (room, callback) => {
      if (!ROOMS.includes(room)) {
        return callback({ ok: false, error: "Cette salle n'existe pas." });
      }

      const poll = getOpenPoll(room);

      if (!poll) {
        return callback({ ok: false, error: "Aucun sondage ouvert dans cette salle." });
      }

      poll.open = false;
      callback({ ok: true });

      const state = getPollState(poll);
      io.to(room).emit("poll:closed", state);
      admin.emit("poll:closed", state);
      console.log(`Poll #${poll.id} closed in ${room}`, state.results);
    });

    socket.on("disconnect", (reason) => {
      console.log(`Admin disconnected (${reason})`);
    });
  });
}

function validatePollInput(data: PollInput): string | null {
  if (typeof data !== "object" || data === null) {
    return "Données du sondage invalides.";
  }

  const { room, question, choices } = data;

  if (!ROOMS.includes(room)) {
    return "Cette salle n'existe pas.";
  }

  if (typeof question !== "string" || question.trim() === "") {
    return "La question est obligatoire.";
  }

  if (!Array.isArray(choices) || choices.length < 2 || choices.length > 4) {
    return "Le sondage doit avoir entre 2 et 4 choix.";
  }

  if (choices.some((choice) => typeof choice !== "string" || choice.trim() === "")) {
    return "Les choix ne peuvent pas être vides.";
  }

  const trimmedChoices = choices.map((choice) => choice.trim());

  if (new Set(trimmedChoices).size !== trimmedChoices.length) {
    return "Les choix doivent être différents.";
  }

  if (getOpenPoll(room)) {
    return "Un sondage est déjà ouvert dans cette salle.";
  }

  return null;
}
