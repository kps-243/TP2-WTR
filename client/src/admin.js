import { io } from "socket.io-client";
import { SERVER_URL } from "./config.js";

const loginSection = document.querySelector("#login");
const loginForm = document.querySelector("#login-form");
const tokenInput = document.querySelector("#token");
const loginError = document.querySelector("#login-error");
const appSection = document.querySelector("#app");
const statusEl = document.querySelector("#status");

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
