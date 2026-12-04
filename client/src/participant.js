import { io } from "socket.io-client";
import { SERVER_URL } from "./config.js";
import { renderPoll } from "./results.js";

const loginSection = document.querySelector("#login");
const loginForm = document.querySelector("#login-form");
const pseudoInput = document.querySelector("#pseudo");
const loginError = document.querySelector("#login-error");
const appSection = document.querySelector("#app");
const meEl = document.querySelector("#me");
const statusEl = document.querySelector("#status");
const roomsEl = document.querySelector("#rooms");
const currentRoomEl = document.querySelector("#current-room");
const roomError = document.querySelector("#room-error");
const membersEl = document.querySelector("#members");
const pollEl = document.querySelector("#poll");
const voteEl = document.querySelector("#vote");
const voteMessage = document.querySelector("#vote-message");
const voteError = document.querySelector("#vote-error");

let myVote = null;

const socket = io(SERVER_URL, {
  transports: ["websocket"],
  autoConnect: false,
});

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();
  loginError.textContent = "";
  socket.auth = { pseudo: pseudoInput.value };
  socket.connect();
});

socket.on("connect", () => {
  loginSection.hidden = true;
  appSection.hidden = false;
  meEl.textContent = socket.auth.pseudo.trim();
  statusEl.textContent = "connecté";
  currentRoomEl.textContent = "aucune";
  roomError.textContent = "";
  membersEl.replaceChildren();
  clearPoll();
});

socket.on("poll:state", (state) => {
  renderPoll(pollEl, state);
  renderVoteButtons(state.poll);
});

socket.on("poll:myVote", (data) => {
  myVote = data;
  voteMessage.textContent = `Vous avez déjà voté : ${data.choice}`;
  for (const button of voteEl.querySelectorAll("button")) {
    button.disabled = true;
  }
});

socket.on("poll:closed", (state) => {
  renderPoll(pollEl, state);
  voteEl.replaceChildren();
});

function clearPoll() {
  pollEl.textContent = "Aucun sondage pour le moment.";
  voteEl.replaceChildren();
  voteMessage.textContent = "";
  voteError.textContent = "";
}

function renderVoteButtons(poll) {
  const alreadyVoted = myVote !== null && myVote.pollId === poll.id;
  const buttons = poll.choices.map((choice) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = choice;
    button.disabled = alreadyVoted;
    button.addEventListener("click", () => vote(poll.id, choice));
    return button;
  });
  voteEl.replaceChildren(...buttons);
}

function vote(pollId, choice) {
  voteMessage.textContent = "";
  voteError.textContent = "";
  socket.emit("poll:vote", { pollId, choice }, (response) => {
    if (!response.ok) {
      voteError.textContent = response.error;
      return;
    }
    myVote = { pollId, choice };
    voteMessage.textContent = `Vote enregistré : ${choice}`;
    for (const button of voteEl.querySelectorAll("button")) {
      button.disabled = true;
    }
  });
}

socket.on("room:members", ({ members }) => {
  const items = members.map((member) => {
    const li = document.createElement("li");
    li.textContent = member === meEl.textContent ? `${member} (vous)` : member;
    return li;
  });
  membersEl.replaceChildren(...items);
});

socket.on("rooms:list", (rooms) => {
  const buttons = rooms.map((room) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = room;
    button.addEventListener("click", () => joinRoom(room));
    return button;
  });
  roomsEl.replaceChildren(...buttons);
});

function joinRoom(room) {
  roomError.textContent = "";
  socket.emit("room:join", room, (response) => {
    if (!response.ok) {
      roomError.textContent = response.error;
      return;
    }
    currentRoomEl.textContent = room;
    clearPoll();
  });
}

socket.on("disconnect", (reason) => {
  statusEl.textContent = `déconnecté (${reason})`;
});

socket.on("connect_error", (error) => {
  if (socket.active) {
    statusEl.textContent = "connexion perdue, reconnexion…";
    return;
  }
  loginSection.hidden = false;
  appSection.hidden = true;
  loginError.textContent = error.message;
});
