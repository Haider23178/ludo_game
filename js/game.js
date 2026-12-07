const COLORS = [
  {id:'red',name:'Ruby',start:0,home:[[1,1],[1,4],[4,1],[4,4]],lane:[[7,1],[7,2],[7,3],[7,4],[7,5]]},
  {id:'green',name:'Jade',start:13,home:[[1,10],[1,13],[4,10],[4,13]],lane:[[1,7],[2,7],[3,7],[4,7],[5,7]]},
  {id:'yellow',name:'Amber',start:26,home:[[10,10],[10,13],[13,10],[13,13]],lane:[[7,13],[7,12],[7,11],[7,10],[7,9]]},
  {id:'blue',name:'Azure',start:39,home:[[10,1],[10,4],[13,1],[13,4]],lane:[[13,7],[12,7],[11,7],[10,7],[9,7]]}
];
const TRACK = [[6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],[0,8],[1,8],[2,8],[3,8],[4,8],[5,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],[7,14],[8,14],[8,13],[8,12],[8,11],[8,10],[8,9],[9,8],[10,8],[11,8],[12,8],[13,8],[14,8],[14,7],[14,6],[13,6],[12,6],[11,6],[10,6],[9,6],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0],[7,0],[6,0]];
const SAFE = [0,8,13,21,26,34,39,47];
const board = document.getElementById('ludoBoard');
const diceFace = document.getElementById('diceFace');
const rollBtn = document.getElementById('rollBtn');
const message = document.getElementById('gameMessage');
let playerCount=Number(new URLSearchParams(location.search).get('players'))||Number(localStorage.getItem('ludoArenaPlayerCount'))||4, current=0, dice=null, rolling=false, winner=null;
let players=[];
let cells={};
let turnSeconds=10, turnInterval=null, botThinking=false;

function setupPlayers(){
  players=COLORS.slice(0,playerCount).map(c=>({...c,tokens:[-1,-1,-1,-1],finished:0,bot:false}));
  // In 2-player mode use opposite seats; in 3-player mode use first three seats.
  if(playerCount===2) players=[{...COLORS[0],tokens:[-1,-1,-1,-1],finished:0,bot:false},{...COLORS[2],tokens:[-1,-1,-1,-1],finished:0,bot:false}];
  const computerMode=new URLSearchParams(location.search).get('mode')==='computer';
  if(computerMode)players.slice(1).forEach(p=>p.bot=true);
  current=0;dice=null;winner=null;rolling=false;botThinking=false;
  if(turnInterval)clearInterval(turnInterval);
}
function cellKey(r,c){return `${r}-${c}`}
function makeCell(r,c,cls=''){
  const el=document.createElement('div');el.className='cell '+cls;el.style.gridRow=r+1;el.style.gridColumn=c+1;board.appendChild(el);cells[cellKey(r,c)]=el;return el;
}
function buildBoard(){
  board.innerHTML='';cells={};
  for(let r=0;r<15;r++)for(let c=0;c<15;c++)makeCell(r,c);
  TRACK.forEach(([r,c],i)=>{let el=cells[cellKey(r,c)];el.classList.add('track');if(SAFE.includes(i))el.classList.add('safe');});
  COLORS.forEach(color=>{
    color.lane.forEach(([r,c])=>cells[cellKey(r,c)].classList.add('lane-'+color.id));
    const base=document.createElement('div');base.className='base '+color.id;
    const inner=document.createElement('div');inner.className='base-inner';
    color.home.forEach((pos)=>{const spot=document.createElement('div');spot.className='home-spot';spot.dataset.home=`${color.id}:${color.home.indexOf(pos)}`;inner.appendChild(spot);});
    base.appendChild(inner);board.appendChild(base);
  });
  const center=document.createElement('div');center.className='center-home';board.appendChild(center);
  renderTokens();
}
function tokenPosition(player,progress){
  if(progress===-1)return null;
  if(progress>=52)return null;
  if(progress>=47)return player.lane[progress-47];
  return TRACK[(player.start+progress)%52];
}
function renderTokens(){
  document.querySelectorAll('.home-spot').forEach(s=>s.innerHTML='');
  Object.values(cells).forEach(c=>{c.querySelectorAll('.token-stack').forEach(x=>x.remove());});
  players.forEach((p,pi)=>{
    p.tokens.forEach((progress,ti)=>{
      const token=document.createElement('button');token.className=`token ${p.id}`;token.textContent=ti+1;token.title=`${p.name} token ${ti+1}`;
      const isMovable=dice!==null && pi===current && !p.bot && !botThinking && canMove(p,progress,dice) && !winner;
      if(isMovable)token.classList.add('selectable');
      token.disabled=!isMovable;
      token.addEventListener('click',()=>moveToken(pi,ti));
      if(progress===-1){
        const spot=document.querySelector(`.home-spot[data-home="${p.id}:${ti}"]`);if(spot)spot.appendChild(token);
      }else if(progress>=52){
        // Finished tokens are displayed in the centre home.
        const center=document.querySelector('.center-home');token.style.width='22%';token.style.height='22%';center.appendChild(token);
      }else{
        const [r,c]=tokenPosition(p,progress);const cell=cells[cellKey(r,c)];
        let stack=cell.querySelector('.token-stack');if(!stack){stack=document.createElement('div');stack.className='token-stack';cell.appendChild(stack);}stack.appendChild(token);
      }
    });
  });
  updatePanels();
}
function canMove(p,progress,roll){
  if(progress===-1)return roll===6;
  return progress+roll<=52;
}
function rollDice(){
  if(rolling||winner||dice!==null||botThinking||players[current]?.bot)return;
  rolling=true;rollBtn.disabled=true;let ticks=0;
  const timer=setInterval(()=>{diceFace.textContent=['⚀','⚁','⚂','⚃','⚄','⚅'][Math.floor(Math.random()*6)];ticks++;if(ticks>=10){clearInterval(timer);dice=1+Math.floor(Math.random()*6);diceFace.textContent=['','⚀','⚁','⚂','⚃','⚄','⚅'][dice];rolling=false;const p=players[current];const moves=p.tokens.some(t=>canMove(p,t,dice));if(!moves){const rolled=dice;message.textContent=`${p.name} rolled ${rolled}. No valid move — turn passes.`;setTimeout(()=>endTurn(true),1100);}else{message.textContent=`${p.name} rolled ${dice}. Choose a glowing token.`;renderTokens();rollBtn.disabled=true;}}},75);
}
function moveToken(pi,ti){
  if(pi!==current||dice===null||winner||(players[pi]?.bot&&!botThinking))return;
  const p=players[pi],old=p.tokens[ti];if(!canMove(p,old,dice))return;
  if(old===-1)p.tokens[ti]=0;else p.tokens[ti]=old+dice;
  const now=p.tokens[ti];
  // Capture only on the shared outer track, never on safe squares.
  if(now>=0&&now<47){
    const abs=(p.start+now)%52;
    if(!SAFE.includes(abs)){
      players.forEach((op,oi)=>{if(oi===pi)return;op.tokens=op.tokens.map(v=>{if(v>=0&&v<47&&(op.start+v)%52===abs){message.textContent=`${p.name} captured ${op.name}'s token!`;return -1;}return v;});});
    }
  }
  if(p.tokens[ti]===52){p.finished++;} // exact finish after the fifth home-lane square
  if(p.tokens.every(v=>v===52)){winner=p;if(turnInterval)clearInterval(turnInterval);message.textContent=`🏆 ${p.name} wins the match!`;dice=null;renderTokens();rollBtn.disabled=true;document.getElementById('turnStatus').textContent='MATCH WINNER';return;}
  const extra=dice===6;botThinking=false;dice=null;renderTokens();
  if(extra){message.textContent=`${p.name} rolled a 6 — roll again!`;rollBtn.disabled=!!p.bot;document.getElementById('diceHint').textContent='EXTRA TURN';startTurnTimer();}
  else endTurn(true);
}
function endTurn(showMessage=true){
  dice=null;botThinking=false;current=(current+1)%players.length;rollBtn.disabled=!!players[current].bot;diceFace.textContent='⚄';document.getElementById('diceHint').textContent='TAP DICE';
  if(showMessage)message.textContent=players[current].bot?`${players[current].name} is controlled by Arena Bot.`:`${players[current].name}'s turn. Roll the dice!`;
  renderTokens();startTurnTimer();
}

function updateTurnClock(){
  const value=document.getElementById('timerValue'),bar=document.getElementById('timerBar'),clock=document.querySelector('.turn-clock');
  if(value)value.textContent=String(turnSeconds);if(bar)bar.style.width=`${turnSeconds*10}%`;if(clock)clock.classList.toggle('warning',turnSeconds<=3);
}
function startTurnTimer(){
  if(turnInterval)clearInterval(turnInterval);turnSeconds=10;updateTurnClock();
  if(winner)return;
  turnInterval=setInterval(()=>{turnSeconds--;updateTurnClock();if(turnSeconds<=0){clearInterval(turnInterval);turnInterval=null;if(!players[current].bot){players[current].bot=true;message.textContent=`${players[current].name} did not respond. Arena Bot has taken over this seat.`;const label=document.getElementById('takeoverLabel');if(label)label.textContent=`${players[current].name} is now controlled by Arena Bot for the rest of this match.`;renderTokens();}cpuTakeover();}},1000);
  if(players[current]?.bot){rollBtn.disabled=true;setTimeout(()=>{if(players[current]?.bot&&!winner&&turnSeconds>0)cpuTakeover();},850);}
}
function cpuTakeover(){
  if(botThinking||winner)return;botThinking=true;if(turnInterval){clearInterval(turnInterval);turnInterval=null;}
  rollBtn.disabled=true;document.getElementById('diceHint').textContent='BOT TURN';message.textContent=`Arena Bot is playing for ${players[current].name}…`;
  const p=players[current];const rolled=1+Math.floor(Math.random()*6);dice=rolled;diceFace.textContent=['','⚀','⚁','⚂','⚃','⚄','⚅'][rolled];
  const choices=p.tokens.map((progress,index)=>canMove(p,progress,rolled)?index:-1).filter(index=>index>=0);
  setTimeout(()=>{
    if(!choices.length){dice=null;botThinking=false;message.textContent=`${p.name} has no valid move. Arena Bot passes the turn.`;endTurn(true);return;}
    const tokenIndex=choices[Math.floor(Math.random()*choices.length)];moveToken(current,tokenIndex);
  },650);
}
function renderSeats(){
  const top=document.getElementById('seatTop'),bottom=document.getElementById('seatBottom');
  const orderTop=['blue','yellow'],orderBottom=['red','green'];
  function seatMarkup(id){
    const pl=players.find(x=>x.id===id);
    if(!pl)return `<div class="seat inactive"></div>`;
    const active=players.indexOf(pl)===current&&!winner;
    const avatar={red:'👩🏻',green:'👨🏻',yellow:'👨🏼',blue:'👩🏼'}[id];
    const count=pl.tokens.filter(t=>t===52).length;
    return `<div class="seat ${id} ${active?'active':''} ${pl.bot?'bot-seat':''}"><div class="avatar">${avatar}</div><div class="seat-info"><b>${pl.name}</b><small>🪙 10K · ${count}/4</small></div></div>`;
  }
  top.innerHTML=orderTop.map(seatMarkup).join('');
  bottom.innerHTML=orderBottom.map(seatMarkup).join('');
  if(players.length===2){
    top.innerHTML=seatMarkup('yellow')+seatMarkup('blue');
    bottom.innerHTML=seatMarkup('red')+`<div class="seat inactive"></div>`;
  }
  if(players.length===3){
    top.innerHTML=seatMarkup('blue')+seatMarkup('yellow');
    bottom.innerHTML=seatMarkup('red')+seatMarkup('green');
    const greenSeat=bottom.lastElementChild;if(greenSeat&&!players.some(x=>x.id==='green'))greenSeat.classList.add('inactive');
  }
}
function updatePanels(){
  const p=players[current];document.getElementById('turnName').textContent=p.name;document.getElementById('turnDot').className=`turn-dot ${p.id}`;
  document.getElementById('turnStatus').textContent=winner?'Match complete':(dice===null?'Roll the dice':'Select a token');
  document.getElementById('playerCountLabel').textContent=`${players.length} IN MATCH`;
  document.getElementById('playerList').innerHTML=players.map((pl,i)=>`<div>${pl.name}</div>`).join('');
  renderSeats();
}
function newGame(){
  playerCount=Number(document.getElementById('playerCount').value);setupPlayers();buildBoard();diceFace.textContent='⚄';rollBtn.disabled=false;document.getElementById('diceHint').textContent='TAP TO ROLL';message.textContent=`${players[0].name}'s turn. Roll the dice!`;startTurnTimer();
}
rollBtn.addEventListener('click',rollDice);
document.getElementById('newGameBtn').addEventListener('click',newGame);
document.getElementById('playerCount').addEventListener('change',newGame);
document.getElementById('playerCount').value=String(playerCount);
newGame();
