import type { Participant } from "./types";

export const ROOMS = ["Salle 1", "Salle 2", "Salle 3"];

export const participants = new Map<string, Participant>();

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
