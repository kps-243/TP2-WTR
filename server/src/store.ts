import type { Participant } from "./types";

export const ROOMS = ["Salle 1", "Salle 2", "Salle 3"];

export const participants = new Map<string, Participant>();

export function isPseudoTaken(pseudo: string): boolean {
  for (const participant of participants.values()) {
    if (participant.pseudo === pseudo) {
      return true;
    }
  }
  return false;
}
