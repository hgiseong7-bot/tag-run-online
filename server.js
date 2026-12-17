const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const crypto = require("crypto");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;

app.use(express.static(__dirname));
app.get("/", (_req, res) => res.sendFile(__dirname + "/index.html"));

const rooms = new Map();
const WIDTH = 600, HEIGHT = 360, SPEED = 4;
const cleanCode = s => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
function makeCode() {
  let code;
  do { code = crypto.randomBytes(3).toString("hex").toUpperCase(); }
  while (rooms.has(code));
  return code;
}
function publicState(room) {
  return {
    code: room.code,
    players: [...room.players.values()].map(p => ({
      id: p.id, x: p.x, y: p.y, color: p.color, name: p.name
    })),
    started: room.started,
    remaining: room.remaining,
    tagger: room.tagger,
    winner: room.winner
  };
}
function emitRoom(room) { io.to(room.code).emit("state", publicState(room)); }
function endRoom(room, winner) {
  if (room.timer) clearInterval(room.timer);
  room.timer = null;
  room.started = false;
  room.winner = winner;
  emitRoom(room);
}
function startRoom(room) {
  if (room.players.size !== 2 || room.started) return;
  room.started = true;
  room.remaining = 180;
  room.winner = "";
  room.tagger = [...room.players.keys()][0];
  emitRoom(room);
  room.timer = setInterval(() => {
    if (!rooms.has(room.code) || !room.started) return;
    room.remaining -= 1;
    if (room.remaining <= 0) {
      room.remaining = 0;
      endRoom(room, "time");
    } else emitRoom(room);
  }, 1000);
}
io.on("connection", socket => {
  socket.on("createRoom", ({name} = {}) => {
    const code = makeCode();
    const room = {
      code, players: new Map(), started: false, remaining: 180,
      tagger: "", winner: "", timer: null
    };
    room.players.set(socket.id, {
      id: socket.id, x: 100, y: 180, color: "#1976d2",
      name: String(name || "플레이어 1").slice(0, 16), keys: {}
    });
    rooms.set(code, room);
    socket.join(code);
    socket.data.room = code;
    socket.emit("joined", {code, player: 1});
    emitRoom(room);
  });

  socket.on("joinRoom", ({code, name} = {}) => {
    code = cleanCode(code);
    const room = rooms.get(code);
    if (!room) return socket.emit("notice", "방을 찾을 수 없습니다. 초대 링크를 확인해 주세요.");
    if (room.players.size >= 2) return socket.emit("notice", "이미 두 명이 참가한 방입니다.");
    if (room.players.has(socket.id)) return;
    room.players.set(socket.id, {
      id: socket.id, x: 500, y: 180, color: "#e53935",
      name: String(name || "플레이어 2").slice(0, 16), keys: {}
    });
    socket.join(code);
    socket.data.room = code;
    socket.emit("joined", {code, player: 2});
    startRoom(room);
    emitRoom(room);
  });

  socket.on("move", keys => {
    const room = rooms.get(socket.data.room);
    if (!room || !room.started) return;
    const p = room.players.get(socket.id);
    if (!p) return;
    const k = keys || {};
    let dx = (k.right ? 1 : 0) - (k.left ? 1 : 0);
    let dy = (k.down ? 1 : 0) - (k.up ? 1 : 0);
    if (dx && dy) { dx *= 0.7071; dy *= 0.7071; }
    p.x = Math.max(22, Math.min(WIDTH - 22, p.x + dx * SPEED));
    p.y = Math.max(22, Math.min(HEIGHT - 22, p.y + dy * SPEED));
    const list = [...room.players.values()];
    if (list.length === 2) {
      const a = list[0], b = list[1];
      if (Math.hypot(a.x - b.x, a.y - b.y) < 34) {
        endRoom(room, room.tagger === a.id ? "tagger" : "runner");
      }
    }
    emitRoom(room);
  });

  socket.on("disconnect", () => {
    const code = socket.data.room;
    const room = rooms.get(code);
    if (!room) return;
    if (room.timer) clearInterval(room.timer);
    room.players.delete(socket.id);
    if (room.players.size === 0) rooms.delete(code);
    else {
      room.started = false;
      room.winner = "disconnect";
      emitRoom(room);
    }
  });
});

server.listen(PORT, () => console.log(`TAG RUN listening on ${PORT}`));
