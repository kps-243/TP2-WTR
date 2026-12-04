import type { Participant, Poll, PollResults, PollState, Vote } from "./types";

export const ROOMS = ["Salle 1", "Salle 2", "Salle 3"];

export const participants = new Map<string, Participant>();

export const polls: Poll[] = [];

export const votes: Vote[] = [];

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

export function getOpenPolls(): Poll[] {
  return polls.filter((poll) => poll.open);
}

export function findPoll(id: number): Poll | undefined {
  return polls.find((poll) => poll.id === id);
}

export function getVote(pollId: number, pseudo: string): Vote | undefined {
  return votes.find((vote) => vote.pollId === pollId && vote.pseudo === pseudo);
}

export function hasVoted(pollId: number, pseudo: string): boolean {
  return getVote(pollId, pseudo) !== undefined;
}

export function addVote(vote: Vote): void {
  votes.push(vote);
}

export function createPoll(room: string, question: string, choices: string[]): Poll {
  const poll: Poll = { id: nextPollId++, room, question, choices, open: true };
  polls.push(poll);
  return poll;
}

export function computeResults(poll: Poll): PollResults {
  const results: PollResults = {};
  for (const choice of poll.choices) {
    results[choice] = 0;
  }
  for (const vote of votes) {
    if (vote.pollId === poll.id) {
      results[vote.choice] += 1;
    }
  }
  return results;
}

export function getPollState(poll: Poll): PollState {
  return { poll, results: computeResults(poll) };
}
