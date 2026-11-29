const $ = s => document.querySelector(s);
const canvas = $('#gameCanvas'), ctx = canvas.getContext('2d');
const colors=['#ef476f','#52d6d6','#ffd166','#06d6a0','#9b5de5','#f78c6b','#457b9d'];
let channel=null, roomCode='', playerId=crypto.randomUUID?.() || String(Date.now()), local=null;
let players={}, started=false, elapsed=0, tasks={}, meeting=false, nearTask=null;

const taskPoints=[{x:150,y:150,name:'Baixar dados'},{x:810,y:155,name:'Conectar fios'},{x:160,y:420,name:'Limpar arquivos'},{x:800,y:410,name:'Calibrar motor'}];

function randomCode(){return Math.random().toString(36).slice(2,7).toUpperCase()}
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('show');setTimeout(()=>e.classList.remove('show'),2200)}
function addPlayer(name){const n=Object.keys(players).length;const p={id:playerId,name:name||'Astronauta',color:colors[n%colors.length],x:480,y:270,vx:0,vy:0,alive:true,role:null,tasks:0,impostor:false};return p}

$('#createRoom').onclick=()=>createRoom();
$('#joinRoom').onclick=()=>joinRoom($('#roomCode').value.trim().toUpper();

function createRoom(){
  roomCode=randomCode(); setupChannel();
  const name=$('#playerName').value.trim()||'Astronauta'; local=addPlayer(name); players[playerId]=local;
  enterRoom(); broadcast({type:'join',player:local});
}
function joinRoom(code){
  if(!code||code.length<4)return toast('Digite um código válido');roomCode=code.toUpperCase();setupChannel();
  const name=$('#playerName').value.trim()||'Astronauta';local=addPlayer(name);players[playerId]=local;enterRoom();broadcast({type:'join',player:local});
}
function setupChannel(){channel=new BroadcastChannel('amonglan-'+roomCode);channel.onmessage=e=>receive(e.data)}
function enterRoom(){started=false;elapsed=0;$('#codeDisplay').textContent=roomCode;switchScreen('room');$('#statusPill').className='status-pill online';$('#statusPill').innerHTML='<i></i> Sala conectada';renderPlayers();toast('Sala aberta: '+roomCode)}
function switchScreen(id){document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));$('#'+id).classList.add('active')}

function broadcast(data){if(channel)channel.postMessage(data)}
function receive(data){
  if(data.type==='join'){if(!players[data.player.id]){players[data.player.id]=data.player;broadcast({type:'state',player:local,players});renderPlayers();toast(data.player.name+' entrou')}}
  if(data.type==='state'){Object.values(data.players).forEach(p=>{if(!players[p.id])players[p.id]=p});if(data.player&&!players[data.player.id])players[data.player.id]=data.player;if(local){broadcast({type:'hello',player:local})}}
  if(data.type==='hello'){players[data.player.id]=data.player;renderPlayers()}
  if(data.type==='move')if(players[data.id]){Object.assign(players[data.id],data.player)}
  if(data.type==='task')if(players[data.id]){players[data.id].tasks=data.tasks;updateTaskProgress()}
  if(data.type==='meeting'){meeting=true;openMeeting()}
  if(data.type==='vote'){data && vote(data.id)}
  if(data.type==='start'){started=true;players=Object.assign({},data.players);elapseStart=Date.now();toast('O jogo começou!')}
}

$('#leaveRoom').onclick=()=>{if(channel)channel.close();players={};roomCode='';switchScreen('lobby');$('#statusPill').className='status-pill';$('#statusPill').innerHTML='<i></i> Desconectado'};
$('#copyCode').onclick=()=>{navigator.clipboard?.writeText(roomCode);toast('Código copiado')};

function renderPlayers(){const list=$('#playerList');list.innerHTML='';Object.values(players).forEach(p=>{const div=document.createElement('div');div.className='player-row';div.innerHTML=`<span class="player-dot" style="background:${p.color}"></span><span>${escapeHtml(p.name)}${p.id===playerId?' (você)':''}</span><b>${p.alive?'ONLINE':'OUT'}</b>`;list.appendChild(div)});
}
function escapeHtml(s){return s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt','"':'&quot;',"'":"&#039;"}[c]))}

const keys={};addEventListener('keydown',e=>keys[e.key.toLower]=true);addEventListener('keyup',e=>keys[e.key.toLower]=false);
function update(){if(!local)return;const speed=3.2;let dx=(keys['d']||keys['arrowright']?1:0)-(keys['a']||keys['arrowleft']?1:0);let dy=(keys['s']||keys['arrowdown']?1:0)-(keys['w']||keys['arrowup']?1:0);if(dx&&dy){dx*=.707;dy*=.707}local.x=Math.max(35,Math.min(925,local.x+dx*speed));local.y=Math.max(35,Math.min(505,local.y+dy*speed));if(dx||dy)broadcast({type:'move',id:playerId,player:local});
  nearTask=null;taskPoints.forEach(t=>{if(Math.hypot(local.x-t.x,local.y-t.y)<55)nearTask=t});
}
function draw(){ctx.clearRect(0,0,960,540);ctx.fillStyle='#30354d';ctx.fillRect(0,0,960,540);ctx.fillStyle='#252941';ctx.fillRect(0,0,960,70);ctx.fillRect(0,470,960,70);ctx.fillRect(0,70,180,400);ctx.fillRect(780,70,180,400);
  ctx.strokeStyle='#41465f';ctx.lineWidth=2;for(let x=0;x<960;x+=60){ctx.beginPath();ctx.moveTo(x,70);ctx.lineTo(x,470);ctx.stroke()}for(let y=70;y<470;y+=60){ctx.beginPath();ctx.moveTo(180,y);ctx.lineTo(780,y);ctx.stroke()}
  taskPoints.forEach(t=>{ctx.fillStyle=nearTask===t?'#ffd166':'#52d6d6';ctx.beginPath();ctx.arc(t.x,t.y,20,0,Math.PI*2);ctx.fill();ctx.fillStyle='#1d2038';ctx.fillRect(t.x-10,t.y-10,20,20)});
  Object.values(players).forEach(p=>{if(!p.alive)return;ctx.save();ctx.translate(p.x,p.y);ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(0,25,24,8,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=p.color;ctx.fillRect(-18,-24,36,48);ctx.beginPath();ctx.arc(0,-22,19,Math.PI,0);ctx.fill();ctx.fillStyle='#83bcc8';ctx.fillRect(5,-18,18,14);ctx.fillStyle='#b8d8df';ctx.fillRect(8,-15,8,5);ctx.fillStyle=p.color;ctx.fillRect(-29,-8,11,28);ctx.restore();ctx.fillStyle='white';ctx.font='bold 12px Segoe UI';ctx.textAlign='center';ctx.fillText(p.name,p.x,p.y-42)});
}

let elapseStart=Date.now();function loop(){update();draw();if(local){elapsed=Math.floor((Date.now()-elapseStart)/1000);$('#gameTimer').textContent=String(Math.floor(elapsed/60)).padStart(2,'0')+':'+String(elapsed%60).padStart(2,'0')}requestAnimationFrame(loop)}loop();

$('#useButton').onclick=()=>{if(!nearTask)return toast('Chegue perto de uma tarefa');openTask(nearTask)};
function openTask(task){$('#taskPanel').classList.add('active');$('#taskTitle').textContent=task.name;const content=$('#taskContent');content.innerHTML='';const done=!!tasks[task.name];
  for(let i=0;i<4;i++){const b=document.createElement('button');b.className='btn secondary';b.textContent=i+1;b.style.margin='5px';b.onclick=()=>{b.style.background='#52d6d6';let count=[...content.children].filter(x=>x.style.backgroundColor==='rgb(82, 214, 214)').length;if(count===4)completeTask(task)}}content.appendChild(b)}
  if(done)content.innerHTML='<p style="color:#52d6d6;font-weight:800">✓ Tarefa concluída</p>';
}
$('#closeTask').onclick=()=>$('#taskPanel').classList.remove('active');
function completeTask(task){tasks[task.name]=true;if(local)local.tasks=Object.keys(tasks).length;broadcast({type:'task',id:playerId,tasks:local.tasks});$('#taskPanel').classList.remove('active');updateTaskProgress();toast('Tarefa concluída!')}
function updateTaskProgress(){const total=Object.keys(players).reduce((n,p)=>n+(players[p].tasks||0),0);const pct=Math.min(100,Math.round(total/16*100));$('#taskProgress i').style.width=pct+'%';$('#taskProgress b').textContent=pct+'%'}

$('#reportButton').onclick=()=>{meeting=true;broadcast({type:'meeting'});openMeeting()};
function openMeeting(){const panel=$('#meetingPanel');panel.classList.add('active');const list=$('#voteList');list.innerHTML='';Object.values(players).forEach(p=>{const b=document.createElement('button');b.className='vote-btn';b.textContent=p.name;b.onclick=()=>{list.querySelectorAll('button').forEach(x=>x.disabled=true);broadcast({type:'vote',id:p.id});panel.classList.remove('active');toast('Voto registrado')}});list.appendChild(b)}}
