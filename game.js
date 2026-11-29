const $=(s)=>document.querySelector(s); const canvas=$('#gameCanvas'),ctx=canvas.getContext('2d');
const colors=['#ef476f','#52d6d6','#ffd166','#06d6a0','#9b5de5','#f78c6b','#457b9d','#b8e0d2','#ff9f1c','#2ec4b6','#c77dff','#80ed99'];
const botNames=['Luna','Nexus','Pixel','Rato','Fênix','Nébula','Cosmo','Biscoito','Laser','Nova','Orion','Saturno'];
const taskPoints=[{x:150,y:150,name:'Baixar dados'},{x:810,y:155,name:'Conectar fios'},{x:160,y:420,name:'Limpar arquivos'},{x:800,y:410,name:'Calibrar motor'}];
let localPlayer=null,players={},completedTasks=new Set(),nearbyTask=null,nearbyTarget=null,elapsedStart=0,lastBotUpdate=0,gameEnded=false,meeting=false,kills=0;

function escapeHtml(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]))}
function toast(m){const el=$('#toast');el.textContent=m;el.classList.add('show');clearTimeout(toast.timeout);toast.timeout=setTimeout(()=>el.classList.remove('show'),2200)}

function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}

function startGame(){
  const total=Number($('#botCount').value), impostors=Math.min(Number($('#impostorCount').value),total-1);
  if(impostors>=total){toast('Impostores precisam ser menores que o total');return}
  players={};completedTasks=new Set();kills=0;gameEnded=false;meeting=false;elapsedStart=Date.now();
  const impostorIds=new Set(shuffle(Array.from({length:total},(_,i)=>i)).slice(0,impostors));
  localPlayer={id:'you',name:$('#playerName').value.trim()||'Astronauta',color:colors[0],x:480,y:270,alive:true,tasks:0,bot:false,impostor:impostorIds.has(0),target:null};
  players.you=localPlayer;
  for(let i=1;i<total;i++){
    const id='bot-'+i;
    players[id]={id,name:botNames[i-1],color:colors[i%colors.length],x:300+(i*70)%500,y:130+(i*95)%330,alive:true,tasks:0,bot:true,impostor:impostorIds.has(i),target:taskPoints[i%taskPoints.length],killCooldown:Math.random()*5000+5000};
  }
  $('#lobby').classList.remove('active');$('#room').classList.add('active');$('#statusPill').innerHTML='<i></i> Partida em andamento';
  if(localPlayer.impostor)toast('Você é o impostor!');else toast('Você é tripulante');
  renderPlayers();requestAnimationFrame(gameLoop);
}

$('#startGame').onclick=startGame;
$('#leaveRoom').onclick=()=>location.reload();
$('#playAgain').onclick=()=>location.reload();

function renderPlayers(){
  const list=$('#playerList');list.innerHTML='';
  Object.values(players).forEach(p=>{const row=document.createElement('div');row.className='player-row';row.innerHTML=`<span class="player-dot" style="background:${p.color}"></span><span>${escapeHtml(p.name)}${p.id==='you'?' (você)':''}</span><b>${p.alive?'ONLINE':'MORTO'}</b>`;list.appendChild(row)});
}

const keys={};window.addEventListener('keydown',e=>keys[e.key.toLowerCase()]=true);window.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);

function updateMovement(){if(!localPlayer||!localPlayer.alive||meeting||gameEnded)return;
  let h=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),v=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);
  if(h&&v){h*=.707;v*=.707}localPlayer.x=Math.max(35,Math.min(925,localPlayer.x+h*3.2));localPlayer.y=Math.max(35,Math.min(505,localPlayer.y+v*3.2);
}

function updateBots(now){if(meeting||gameEnded)return;if(now-lastBotUpdate<80)return;lastBotUpdate=now;
  Object.values(players).forEach(p=>{if(!p.bot||!p.alive)return;
    if(p.impostor){p.killCooldown-=80;const targets=Object.values(players).filter(t=>t.id!==p.id&&t.alive&&!t.impostor);if(targets.length){const target=targets.sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];const d=Math.hypot(target.x-p.x,target.y-p.y);
      if(d<35&&p.killCooldown<0){eliminate(target,p);p.killCooldown=6500}else if(d<300){moveToward(p,target.x,target.y,.9)}else{moveRandom(p)}}
    }else{if(!p.target)p.target=taskPoints[Math.floor(Math.random()*taskPoints.length)];const d=Math.hypot(p.target.x-p.x,p.target.y-p.y);if(d<12){p.tasks=Math.min(4,p.tasks+1);p.target=null}else moveToward(p,p.target.x,p.target.y,.75)}
  });
}

function moveToward(p,x,y,speed){const d=Math.hypot(x-p.x,y-p.y)||1;p.x=Math.max(35,Math.min(925,p.x+(x-p.x)/d*speed));p.y=Math.max(35,Math.min(505,p.y+(y-p.y)/d*speed)}
function moveRandom(p){if(!p.randomTarget||Math.hypot(p.randomTarget.x-p.x,p.randomTarget.y-p.y)<20)p.randomTarget={x:200+Math.random()*560,y:100+Math.random()*340};moveToward(p,p.randomTarget.x,p.randomTarget.y,.55)}

function eliminate(p,killer){p.alive=false;kills++;renderPlayers();toast(killer?`${killer.name} eliminou ${p.name}`:`${p.name} foi eliminado`);checkWin()}

function drawGame(){ctx.clearRect(0,0,960,540);ctx.fillStyle='#30354d';ctx.fillRect(0,0,960,540);ctx.fillStyle='#252941';ctx.fillRect(0,0,960,70);ctx.fillRect(0,470,960,70);ctx.fillRect(0,70,180,400);ctx.fillRect(780,70,180,400);
  ctx.strokeStyle='#41465f';ctx.lineWidth=2;for(let x=0;x<960;x+=60){ctx.beginPath();ctx.moveTo(x,70);ctx.lineTo(x,470);ctx.stroke()}for(let y=70;y<470;y+=60){ctx.beginPath();ctx.moveTo(180,y);ctx.lineTo(780,y);ctx.stroke}
  taskPoints.forEach(t=>{ctx.fillStyle=nearbyTask===t?'#ffd166':'#52d6d6';ctx.beginPath();ctx.arc(t.x,t.y,20,0,Math.PI*2);ctx.fill();ctx.fillStyle='#1d2038';ctx.fillRect(t.x-10,t.y-10,20,20)});
  Object.values(players).forEach(p=>{if(!p.alive)return;ctx.save();ctx.translate(p.x,p.y);ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(0,25,24,8,0,Math.PI*2);ctx.fill();ctx.fillStyle=p.color;ctx.fillRect(-18,-24,36,48);ctx.beginPath();ctx.arc(0,-22,19,Math.PI,0);ctx.fill();ctx.fillStyle='#83bcc8';ctx.fillRect(5,-18,18,14);ctx.restore();ctx.fillStyle='white';ctx.font='bold 12px Segoe UI';ctx.textAlign='center';ctx.fillText(p.name,p.x,p.y-42)});
}

function gameLoop(now){updateMovement();updateBots(now);drawGame();if(localPlayer){const elapsed=Math.floor((Date.now()-elapsedStart)/1000);$('#gameTimer').textContent=`${String(Math.floor(elapsed/60)).padStart(2,'0')}:${String(elapsed%60).padStart(2,'0')}`;nearbyTask=null;taskPoints.forEach(t=>{if(Math.hypot(localPlayer.x-t.x,localPlayer.y-t.y)<55)nearbyTask=t});nearbyTarget=null;Object.values(players).forEach(p=>{if(p.id!==localPlayer.id&&p.alive&&Math.hypot(localPlayer.x-p.x,localPlayer.y-p.y)<42)nearbyTarget=p});$('#killButton').hidden=!localPlayer.impostor||!!nearbyTarget===false}if(!gameEnded)requestAnimationFrame(gameLoop)}

$('#useButton').onclick=()=>{if(!localPlayer.alive)return;if(!nearbyTask)return toast('Chegue perto de uma tarefa');openTask(nearbyTask)};
function openTask(task){if(localPlayer.impostor)return toast('Impostores não podem fazer tarefas');$('#taskPanel').classList.add('active');$('#taskTitle').textContent=task.name;const content=$('#taskContent');content.innerHTML='';if(completedTasks.has(task.name)){content.innerHTML='<p style="color:#52d6d6;font-weight:800">✓ Tarefa concluída</p>';return}for(let i=0;i<4;i++){const b=document.createElement('button');b.className='btn secondary';b.textContent=i+1;b.style.margin='5px';b.onclick=()=>{b.style.background='#52d6d6';if([...content.querySelectorAll('button')].every(x=>x.style.background==='rgb(82, 214, 214)')){completedTasks.add(task.name);localPlayer.tasks=completedTasks.size;$('#taskPanel').classList.remove('active');updateTaskProgress();toast('Tarefa concluída!');checkWin()}};content.appendChild(b)}}
$('#closeTask').onclick=()=>$('#taskPanel').classList.remove('active');

function updateTaskProgress(){const crew=Object.values(players).filter(p=>!p.impostor&&p.alive);const botTask=crew.filter(p=>p.bot).reduce((s,p)=>s+p.tasks,0);const percent=Math.min(100,Math.round(((completedTasks.size+botTask)/(Math.max(1,crew.length)*4))*100));$('#taskProgress i').style.width=percent+'%';$('#taskProgress b').textContent=percent+'%' }

$('#killButton').onclick=()=>{if(localPlayer.impostor&&nearbyTarget&&nearbyTarget.alive){eliminate(nearbyTarget,localPlayer);$('#killButton').hidden=true}};
$('#reportButton').onclick=()=>openMeeting();

function openMeeting(){if(gameEnded)return;meeting=true;const panel=$('#meetingPanel'),list=$('#voteList');panel.classList.add('active');list.innerHTML='';Object.values(players).filter(p=>p.alive).forEach(p=>{const b=document.createElement('button');b.className='vote-btn';b.textContent=p.name;b.onclick=()=>processVote(p);list.appendChild(b)});const skip=document.createElement('button');skip.className='vote-btn';skip.textContent='Pular';skip.onclick=()=>processVote(null);list.appendChild(skip)}
function processVote(choice){$('#meetingPanel').classList.remove('active');if(choice){const protectedAlive=choice.impostor?choice:choice;eliminate(choice,{name:'A votação'})}meeting=false;checkWin();if(!gameEnded){toast(choice?'Resultado da votação: '+choice.name+' foi eliminado':'Ninguém foi eliminado');renderPlayers()}}

function checkWin(){const alive=Object.values(players).filter(p=>p.alive),impostors=alive.filter(p=>p.impostor),crew=alive.filter(p=>!p.impostor);const progress=Math.min(100,Math.round((completedTasks.size/(Math.max(1,Object.values(players).filter(p=>!p.impostor).length)*4))*100));if(impostors.length===0)endGame(true,'Todos os impostores foram eliminados.');else if(impostors.length>=crew.length)endGame(false,'Os impostores dominaram a nave.');else if(progress>=100)endGame(true,'Todas as tarefas foram concluídas.')}
function endGame(victory,text){gameEnded=true;$('#resultTitle').textContent=victory?'Vitória!':'Derrota';$('#resultText').textContent=text+'\nImpostores: '+Object.values(players).filter(p=>p.impostor).map(p=>p.name).join(', ');$('#resultPanel').classList.add('active');renderPlayers()}

drawGame();
