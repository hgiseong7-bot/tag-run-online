const socket = io();
const $ = id => document.getElementById(id);
const canvas = $("game"), ctx = canvas.getContext("2d");
let roomCode = "", myPlayer = 0, state = null;
const keys = {up:false,down:false,left:false,right:false};
let lastMove = 0;

function say(text) { $("notice").textContent = text || ""; }
function formatTime(n) {
  const m = Math.floor(n / 60), s = n % 60;
  return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
}
function inviteUrl() {
  const u = new URL(location.href);
  u.searchParams.set("room", roomCode);
  return u.toString();
}
function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#dceccf"; ctx.fillRect(0, 0, 600, 360);
  ctx.strokeStyle = "#b8d2a8"; ctx.lineWidth = 2;
  for (let x=0; x<=600; x+=40) { ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,360); ctx.stroke(); }
  for (let y=0; y<=360; y+=40) { ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(600,y); ctx.stroke(); }
  if (!state) {
    ctx.fillStyle = "#31435a"; ctx.font = "bold 24px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("방을 만들거나 참가해 주세요", 300, 185);
    return;
  }
  for (const p of state.players) {
    ctx.beginPath(); ctx.arc(p.x, p.y, 18, 0, Math.PI*2);
    ctx.fillStyle = p.color; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = "#ffffff"; ctx.stroke();
    ctx.fillStyle = "#102033"; ctx.font = "bold 13px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(p.id === state.tagger ? "술래" : "도망", p.x, p.y - 27);
  }
  if (state.players.length < 2) {
    ctx.fillStyle = "#24364b"; ctx.font = "bold 20px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("친구가 참가하기를 기다리는 중...", 300, 330);
  }
}
function updateHud() {
  if (!state) return;
  $("timer").textContent = formatTime(state.remaining);
  const me = state.players.find(p => p.id === socket.id);
  $("role").textContent = me ? (me.id === state.tagger ? "당신은 술래!" : "도망자!") : "관전 중";
  if (state.winner === "tagger") $("message").textContent = "술래가 잡았습니다!";
  else if (state.winner === "runner") $("message").textContent = "도망자가 잡히지 않았습니다!";
  else if (state.winner === "time") $("message").textContent = "3분 종료! 도망자 승리!";
  else if (state.winner === "disconnect") $("message").textContent = "상대방 연결이 끊겼습니다.";
  else $("message").textContent = state.started ? "상대를 잡거나 3분 동안 도망치세요!" : "두 명이 참가하면 자동으로 시작합니다.";
}
function refresh() { render(); updateHud(); }

socket.on("joined", data => {
  roomCode = data.code; myPlayer = data.player;
  $("roomInfo").textContent = `방 코드: ${roomCode} · ${myPlayer}번 플레이어`;
  $("copy").disabled = false;
  say("방에 들어왔습니다. 친구에게 초대 링크를 보내세요.");
  history.replaceState({}, "", inviteUrl());
});
socket.on("state", s => { state = s; refresh(); });
socket.on("notice", say);
socket.on("connect", () => {
  const code = new URLSearchParams(location.search).get("room");
  if (code && !roomCode) {
    $("roomInput").value = code;
    socket.emit("joinRoom", {code, name: "플레이어 2"});
  }
});
$("create").addEventListener("click", () => {
  if (!socket.connected) return say("서버에 연결 중입니다. 잠시 후 다시 시도해 주세요.");
  socket.emit("createRoom", {name: "플레이어 1"});
});
$("join").addEventListener("click", () => {
  const code = $("roomInput").value.trim();
  if (!code) return say("방 코드를 입력해 주세요.");
  socket.emit("joinRoom", {code, name: "플레이어 2"});
});
$("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(inviteUrl());
    say("초대 링크를 복사했습니다. 친구에게 보내세요!");
  } catch {
    prompt("아래 링크를 복사해서 친구에게 보내세요:", inviteUrl());
  }
});
function sendMove() {
  const now = performance.now();
  if (now - lastMove < 45) return;
  lastMove = now;
  socket.emit("move", keys);
}
document.addEventListener("keydown", e => {
  const map = {ArrowUp:"up",w:"up",ArrowDown:"down",s:"down",ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right"};
  const dir = map[e.key];
  if (dir) { e.preventDefault(); keys[dir] = true; sendMove(); }
});
document.addEventListener("keyup", e => {
  const map = {ArrowUp:"up",w:"up",ArrowDown:"down",s:"down",ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right"};
  const dir = map[e.key];
  if (dir) { keys[dir] = false; sendMove(); }
});
document.querySelectorAll("[data-dir]").forEach(btn => {
  const dir = btn.dataset.dir;
  const down = e => { e.preventDefault(); keys[dir] = true; sendMove(); };
  const up = e => { e.preventDefault(); keys[dir] = false; sendMove(); };
  btn.addEventListener("pointerdown", down);
  ["pointerup","pointercancel","pointerleave"].forEach(ev => btn.addEventListener(ev, up));
});
setInterval(() => { if (Object.values(keys).some(Boolean)) sendMove(); }, 55);
render();
