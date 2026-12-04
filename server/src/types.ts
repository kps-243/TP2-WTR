import type { Server } from "socket.io";

export type Participant = {
  pseudo: string;
  room: string | null;
};

export type Poll = {
  id: number;
  room: string;
  question: string;
  choices: string[];
  open: boolean;
};

export type Vote = {
  pollId: Poll["id"];
  pseudo: Participant["pseudo"];
  choice: string;
};

export type AckResponse = { ok: true } | { ok: false; error: string };

export type PollInput = {
  room: string;
  question: string;
  choices: string[];
};

export type PollOpenResponse = { ok: true; poll: Poll } | { ok: false; error: string };

export type ClientToServerEvents = {
  "room:join": (room: string, callback: (response: AckResponse) => void) => void;
  "poll:open": (data: PollInput, callback: (response: PollOpenResponse) => void) => void;
};

export type ServerToClientEvents = {
  "rooms:list": (rooms: string[]) => void;
  "room:members": (data: { room: string; members: string[] }) => void;
};

export type InterServerEvents = Record<string, never>;

export type SocketData = {
  pseudo: string;
};

export type AppServer = Server<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;
