import { io } from "socket.io-client";
import { SERVER_URL } from "./config.js";

const statusEl = document.querySelector("#status");

const socket = io(SERVER_URL, {
  transports: ["websocket"],
});

socket.on("connect", () => {
  statusEl.textContent = `connecté (${socket.id})`;
});

socket.on("disconnect", (reason) => {
  statusEl.textContent = `déconnecté (${reason})`;
});

socket.on("connect_error", (error) => {
  statusEl.textContent = `erreur : ${error.message}`;
});
