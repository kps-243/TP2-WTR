import { getPollState } from "../store";
import type { AppServer, Poll } from "../types";

export function broadcastPoll(
  io: AppServer,
  event: "poll:state" | "poll:closed",
  poll: Poll,
): void {
  const state = getPollState(poll);
  io.to(poll.room).emit(event, state);
  io.of("/admin").emit(event, state);
}
