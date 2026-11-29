const $ = (selector) => document.querySelector(selector);
const canvas = $('#gameCanvas');
const ctx = canvas.getContext('2d');

const colors = ['#ef476f','#52d6d6','#ffd166','#06d6a0','#9b5de5','#f78c6b','#457b9d'];
const playerId = (crypto.randomUUID && crypto.randomUUID()) || `${Date.now()}-${Math.random()}`;

let channel = null;
let roomCode = '';
let localPlayer = null;
let players = {};
let elapsedStart = Date.now();
let completedTasks = new Set();
let nearbyTask = null;

const taskPoints = [
  { x: 150, y: 150, name: 'Baixar dados' },
  { x: 810, y: 155, name: 'Conectar fios' },
  { x: 160, y: 420, name: 'Limpar arquivos' },
  { x: 800, y: 410, name: 'Calibrar motor' }
];

function randomCode() {
  return Math.random().toString(36).slice(2, 7).toUpperCase();
}

function toast(message) {
  const element = $('#toast');
  element.textContent = message;
  element.classList.add('show');
  window.clearTimeout(toast.timeout);
  toast.timeout = window.setTimeout(() => element.classList.remove('show'), 2200);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
  })[character]);
}

function makePlayer(name) {
  const index = Object.keys(players).length;
  return {
    id: playerId,
    name: name || 'Astronauta',
    color: colors[index % colors.length],
    x: 480,
    y: 270,
    alive: true,
    tasks: 0
  };
}

function setupChannel(code) {
  if (!('BroadcastChannel' in window)) {
    toast('Esta versão precisa de BroadcastChannel');
    return;
  }
  if (channel) channel.close();
  channel = new BroadcastChannel(`amonglan-${code}`);
  channel.onmessage = (event) => receive(event.data);
}

function broadcast(data) {
  if (channel) channel.postMessage(data);
}

function enterRoom(code) {
  roomCode = code;
  $('#codeDisplay').textContent = code;
  document.querySelectorAll('.screen').forEach((screen) => screen.classList.remove('active'));
  $('#room').classList.add('active');
  $('#statusPill').className = 'status-pill online';
  $('#statusPill').innerHTML = '<i></i> Sala conectada';
  elapsedStart = Date.now();
  renderPlayers();
  toast(`Sala aberta: ${code}`);
}

function createRoom() {
  const code = randomCode();
  const name = $('#playerName').value.trim() || 'Astronauta';
  localPlayer = makePlayer(name);
  players[playerId] = localPlayer;
  setupChannel(code);
  enterRoom(code);
  broadcast({ type: 'join', player: localPlayer });
}

function joinRoom() {
  const code = $('#roomCode').value.trim().toUpperCase();
  if (code.length < 4) {
    toast('Digite um código válido');
    return;
  }
  const name = $('#playerName').value.trim() || 'Astronauta';
  localPlayer = makePlayer(name);
  players[playerId] = localPlayer;
  setupChannel(code);
  enterRoom(code);
  broadcast({ type: 'join', player: localPlayer });
}

$('#createRoom').onclick = createRoom;
$('#joinRoom').onclick = joinRoom;

function receive(data) {
  if (!data || !data.type) return;

  if (data.type === 'join' && data.player && data.player.id !== playerId) {
    players[data.player.id] = data.player;
    renderPlayers();
    toast(`${data.player.name} entrou`);
    broadcast({ type: 'state', player: localPlayer, players });
  }

  if (data.type === 'state' && data.players) {
    Object.values(data.players).forEach((player) => {
      if (player.id !== playerId) players[player.id] = player;
    });
    if (data.player && data.player.id !== playerId) {
      players[data.player.id] = data.player;
    }
    renderPlayers();
  }

  if (data.type === 'hello' && data.player && data.player.id !== playerId) {
    players[data.player.id] = data.player;
    renderPlayers();
  }

  if (data.type === 'move' && data.player && players[data.player.id]) {
    Object.assign(players[data.player.id], data.player);
  }

  if (data.type === 'task' && data.playerId && players[data.playerId]) {
    players[data.playerId].tasks = data.tasks || 0;
    updateTaskProgress();
  }

  if (data.type === 'meeting') openMeeting();
}

$('#leaveRoom').onclick = () => {
  if (channel) channel.close();
  channel = null;
  players = {};
  roomCode = '';
  localPlayer = null;
  document.querySelectorAll('.screen').forEach((screen) => screen.classList.remove('active'));
  $('#lobby').classList.add('active');
  $('#statusPill').className = 'status-pill';
  $('#statusPill').innerHTML = '<i></i> Desconectado';
};

$('#copyCode').onclick = async () => {
  try {
    await navigator.clipboard.writeText(roomCode);
    toast('Código copiado');
  } catch (error) {
    toast(`Código: ${roomCode}`);
  }
};

function renderPlayers() {
  const list = $('#playerList');
  list.innerHTML = '';
  Object.values(players).forEach((player) => {
    const row = document.createElement('div');
    row.className = 'player-row';
    row.innerHTML = `<span class="player-dot" style="background:${player.color}"></span><span>${escapeHtml(player.name)}${player.id === playerId ? ' (você)' : ''}</span><b>ONLINE</b>`;
    list.appendChild(row);
  });
}

const keys = {};
window.addEventListener('keydown', (event) => keys[event.key.toLowerCase()] = true);
window.addEventListener('keyup', (event) => keys[event.key.toLowerCase()] = false);

function updateMovement() {
  if (!localPlayer) return;
  let horizontal = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
  let vertical = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);

  if (horizontal && vertical) {
    horizontal *= 0.707;
    vertical *= 0.707;
  }

  localPlayer.x = Math.max(35, Math.min(925, localPlayer.x + horizontal * 3.2));
  localPlayer.y = Math.max(35, Math.min(505, localPlayer.y + vertical * 3.2));

  if (horizontal || vertical) {
    broadcast({ type: 'move', player: localPlayer });
  }

  nearbyTask = null;
  taskPoints.forEach((task) => {
    if (Math.hypot(localPlayer.x - task.x, localPlayer.y - task.y) < 55) nearbyTask = task;
  });
}

function drawGame() {
  ctx.clearRect(0, 0, 960, 540);
  ctx.fillStyle = '#30354d';
  ctx.fillRect(0, 0, 960, 540);
  ctx.fillStyle = '#252941';
  ctx.fillRect(0, 0, 960, 70);
  ctx.fillRect(0, 470, 960, 70);
  ctx.fillRect(0, 70, 180, 400);
  ctx.fillRect(780, 70, 180, 400);

  ctx.strokeStyle = '#41465f';
  ctx.lineWidth = 2;
  for (let x = 0; x < 960; x += 60) {
    ctx.beginPath(); ctx.moveTo(x, 70); ctx.lineTo(x, 470); ctx.stroke();
  }
  for (let y = 70; y < 470; y += 60) {
    ctx.beginPath(); ctx.moveTo(180, y); ctx.lineTo(780, y); ctx.stroke();
  }

  taskPoints.forEach((task) => {
    ctx.fillStyle = nearbyTask === task ? '#ffd166' : '#52d6d6';
    ctx.beginPath(); ctx.arc(task.x, task.y, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1d2038';
    ctx.fillRect(task.x - 10, task.y - 10, 20, 20);
  });

  Object.values(players).forEach((player) => {
    if (!player.alive) return;
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    ctx.beginPath(); ctx.ellipse(0, 25, 24, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = player.color;
    ctx.fillRect(-18, -24, 36, 48);
    ctx.beginPath(); ctx.arc(0, -22, 19, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#83bcc8';
    ctx.fillRect(5, -18, 18, 14);
    ctx.fillStyle = player.color;
    ctx.fillRect(-29, -8, 11, 28);
    ctx.restore();

    ctx.fillStyle = 'white';
    ctx.font = 'bold 12px Segoe UI';
    ctx.textAlign = 'center';
    ctx.fillText(player.name, player.x, player.y - 42);
  });
}

function gameLoop() {
  updateMovement();
  drawGame();
  if (localPlayer) {
    const elapsed = Math.floor((Date.now() - elapsedStart) / 1000);
    $('#gameTimer').textContent = `${String(Math.floor(elapsed / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`;
  }
  requestAnimationFrame(gameLoop);
}
gameLoop();

$('#useButton').onclick = () => {
  if (!nearbyTask) {
    toast('Chegue perto de uma tarefa');
    return;
  }
  openTask(nearbyTask);
};

function openTask(task) {
  $('#taskPanel').classList.add('active');
  $('#taskTitle').textContent = task.name;
  const content = $('#taskContent');
  content.innerHTML = '';

  if (completedTasks.has(task.name)) {
    content.innerHTML = '<p style="color:#52d6d6;font-weight:800">✓ Tarefa concluída</p>';
    return;
  }

  for (let i = 0; i < 4; i++) {
    const button = document.createElement('button');
    button.className = 'btn secondary';
    button.textContent = i + 1;
    button.style.margin = '5px';
    button.onclick = () => {
      button.style.background = '#52d6d6';
      const completed = [...content.querySelectorAll('button')]
        .filter((item) => item.style.background === 'rgb(82, 214, 214)').length;
      if (completed === 4) completeTask(task);
    };
    content.appendChild(button);
  }
}

$('#closeTask').onclick = () => $('#taskPanel').classList.remove('active');

function completeTask(task) {
  completedTasks.add(task.name);
  if (localPlayer) localPlayer.tasks = completedTasks.size;
  broadcast({ type: 'task', playerId, tasks: completedTasks.size });
  $('#taskPanel').classList.remove('active');
  updateTaskProgress();
  toast('Tarefa concluída!');
}

function updateTaskProgress() {
  const total = Object.values(players).reduce((sum, player) => sum + (player.tasks || 0), 0);
  const percent = Math.min(100, Math.round((total / 16) * 100));
  $('#taskProgress i').style.width = `${percent}%`;
  $('#taskProgress b').textContent = `${percent}%`;
}

$('#reportButton').onclick = () => {
  broadcast({ type: 'meeting' });
  openMeeting();
};

function openMeeting() {
  const panel = $('#meetingPanel');
  const list = $('#voteList');
  panel.classList.add('active');
  list.innerHTML = '';

  Object.values(players).forEach((player) => {
    const button = document.createElement('button');
    button.className = 'vote-btn';
    button.textContent = player.name;
    button.onclick = () => {
      list.querySelectorAll('button').forEach((item) => item.disabled = true);
      panel.classList.remove('active');
      toast(`Voto registrado: ${player.name}`);
    };
    list.appendChild(button);
  });
}
