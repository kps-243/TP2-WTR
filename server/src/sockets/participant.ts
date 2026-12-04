import {
  addVote,
  findPoll,
  getOpenPoll,
  getPollState,
  getRoomMembers,
  getVote,
  hasVoted,
  isPseudoTaken,
  participants,
  ROOMS,
} from "../store";
import type { AppServer } from "../types";
import { broadcastPoll } from "./broadcast";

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

    socket.emit("rooms:list", ROOMS);

    socket.on("room:join", (room, callback) => {
      const participant = participants.get(socket.id);

      if (!participant) {
        return callback({ ok: false, error: "Participant inconnu." });
      }

      if (!ROOMS.includes(room)) {
        return callback({ ok: false, error: "Cette salle n'existe pas." });
      }

      if (participant.room === room) {
        return callback({ ok: false, error: "Vous êtes déjà dans cette salle." });
      }

      const previousRoom = participant.room;

      if (previousRoom !== null) {
        socket.leave(previousRoom);
      }

      socket.join(room);
      participant.room = room;
      callback({ ok: true });
      console.log(`${pseudo} joined ${room}`, [...socket.rooms]);

      if (previousRoom !== null) {
        broadcastRoomMembers(io, previousRoom);
      }
      broadcastRoomMembers(io, room);

      const openPoll = getOpenPoll(room);
      if (openPoll) {
        socket.emit("poll:state", getPollState(openPoll));

        const myVote = getVote(openPoll.id, pseudo);
        if (myVote) {
          socket.emit("poll:myVote", { pollId: myVote.pollId, choice: myVote.choice });
        }
      }
    });

    socket.on("poll:vote", (data, callback) => {
      const participant = participants.get(socket.id);

      if (!participant) {
        return callback({ ok: false, error: "Participant inconnu." });
      }

      if (typeof data !== "object" || data === null) {
        return callback({ ok: false, error: "Données du vote invalides." });
      }

      const poll = findPoll(data.pollId);

      if (!poll) {
        return callback({ ok: false, error: "Ce sondage n'existe pas." });
      }

      if (!poll.open) {
        return callback({ ok: false, error: "Ce sondage est clos." });
      }

      if (participant.room !== poll.room) {
        return callback({ ok: false, error: "Vous n'êtes pas dans la salle de ce sondage." });
      }

      if (!poll.choices.includes(data.choice)) {
        return callback({ ok: false, error: "Ce choix n'existe pas." });
      }

      if (hasVoted(poll.id, participant.pseudo)) {
        return callback({ ok: false, error: "Vous avez déjà voté pour ce sondage." });
      }

      addVote({ pollId: poll.id, pseudo: participant.pseudo, choice: data.choice });
      callback({ ok: true });
      broadcastPoll(io, "poll:state", poll);
      console.log(`${participant.pseudo} voted "${data.choice}" on poll #${poll.id}`);
    });

    socket.on("disconnect", (reason) => {
      const room = participants.get(socket.id)?.room ?? null;
      participants.delete(socket.id);
      console.log(`${pseudo} disconnected (${reason})`);

      if (room !== null) {
        broadcastRoomMembers(io, room);
      }
    });
  });
}

function broadcastRoomMembers(io: AppServer, room: string): void {
  io.to(room).emit("room:members", { room, members: getRoomMembers(room) });
}
