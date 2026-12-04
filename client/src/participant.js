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
});

socket.on("poll:closed", (state) => {
  renderPoll(pollEl, state);
});

function clearPoll() {
  pollEl.textContent = "Aucun sondage pour le moment.";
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
