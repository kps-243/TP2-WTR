import { io } from "socket.io-client";
import { SERVER_URL } from "./config.js";

const loginSection = document.querySelector("#login");
const loginForm = document.querySelector("#login-form");
const pseudoInput = document.querySelector("#pseudo");
const loginError = document.querySelector("#login-error");
const appSection = document.querySelector("#app");
const meEl = document.querySelector("#me");
const statusEl = document.querySelector("#status");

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
});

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
