import type { Participant, Poll } from "./types";

export const ROOMS = ["Salle 1", "Salle 2", "Salle 3"];

export const participants = new Map<string, Participant>();

export const polls: Poll[] = [];

let nextPollId = 1;

export function getRoomMembers(room: string): string[] {
  return [...participants.values()]
    .filter((participant) => participant.room === room)
    .map((participant) => participant.pseudo);
}

export function isPseudoTaken(pseudo: string): boolean {
  for (const participant of participants.values()) {
    if (participant.pseudo === pseudo) {
      return true;
    }
  }
  return false;
}

export function getOpenPoll(room: string): Poll | undefined {
  return polls.find((poll) => poll.room === room && poll.open);
}

export function createPoll(room: string, question: string, choices: string[]): Poll {
  const poll: Poll = { id: nextPollId++, room, question, choices, open: true };
  polls.push(poll);
  return poll;
}
