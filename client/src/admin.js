import { io } from "socket.io-client";
import { SERVER_URL } from "./config.js";
import { renderPoll } from "./results.js";

const loginSection = document.querySelector("#login");
const loginForm = document.querySelector("#login-form");
const tokenInput = document.querySelector("#token");
const loginError = document.querySelector("#login-error");
const appSection = document.querySelector("#app");
const statusEl = document.querySelector("#status");
const pollForm = document.querySelector("#poll-form");
const roomSelect = document.querySelector("#room-select");
const questionInput = document.querySelector("#question");
const choiceInputs = document.querySelectorAll(".choice");
const pollMessage = document.querySelector("#poll-message");
const pollError = document.querySelector("#poll-error");
const closeButton = document.querySelector("#close-button");
const resultsEl = document.querySelector("#results");

const socket = io(`${SERVER_URL}/admin`, {
  transports: ["websocket"],
  autoConnect: false,
});

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();
  loginError.textContent = "";
  socket.auth = { token: tokenInput.value };
  socket.connect();
});

socket.on("connect", () => {
  loginSection.hidden = true;
  appSection.hidden = false;
  statusEl.textContent = "connecté";
});

socket.on("rooms:list", (rooms) => {
  const options = rooms.map((room) => {
    const option = document.createElement("option");
    option.value = room;
    option.textContent = room;
    return option;
  });
  roomSelect.replaceChildren(...options);
});

pollForm.addEventListener("submit", (event) => {
  event.preventDefault();
  pollMessage.textContent = "";
  pollError.textContent = "";

  const choices = [...choiceInputs]
    .map((input) => input.value)
    .filter((value) => value.trim() !== "");

  const data = {
    room: roomSelect.value,
    question: questionInput.value,
    choices,
  };

  socket.emit("poll:open", data, (response) => {
    if (!response.ok) {
      pollError.textContent = response.error;
      return;
    }
    const { poll } = response;
    pollMessage.textContent = `Sondage #${poll.id} ouvert dans ${poll.room} : ${poll.question}`;
    pollForm.reset();
  });
});

closeButton.addEventListener("click", () => {
  pollMessage.textContent = "";
  pollError.textContent = "";

  const room = roomSelect.value;

  socket.emit("poll:close", room, (response) => {
    if (!response.ok) {
      pollError.textContent = response.error;
      return;
    }
    pollMessage.textContent = `Sondage de ${room} clos.`;
  });
});

socket.on("poll:state", (state) => {
  renderPoll(getPollContainer(state.poll.id), state);
});

socket.on("poll:closed", (state) => {
  renderPoll(getPollContainer(state.poll.id), state);
});

function getPollContainer(pollId) {
  let container = resultsEl.querySelector(`[data-poll-id="${pollId}"]`);
  if (!container) {
    container = document.createElement("div");
    container.dataset.pollId = String(pollId);
    resultsEl.prepend(container);
  }
  return container;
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
