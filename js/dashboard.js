const toast=document.getElementById('toast');
function showToast(text){if(!toast)return;toast.textContent=text;toast.classList.add('show');clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>toast.classList.remove('show'),2600);}
const session=(()=>{try{return JSON.parse(localStorage.getItem('ludoArenaDemoSession'));}catch{return null;}})();
const name=session?.username||'Player';
const welcome=document.getElementById('welcomeName');if(welcome)welcome.textContent=name;
const profile=document.getElementById('profileName');if(profile)profile.textContent=name;
let selectedPlayers=Number(localStorage.getItem('ludoArenaPlayerCount'))||4;
function updatePlayerPick(){document.querySelectorAll('.player-pick').forEach(btn=>btn.classList.toggle('selected',Number(btn.dataset.players)===selectedPlayers));const hint=document.getElementById('setupHint');if(hint)hint.textContent=`${selectedPlayers}-player game selected. Play locally or practice against Arena Bot.`;}
document.querySelectorAll('.player-pick').forEach(btn=>btn.addEventListener('click',()=>{selectedPlayers=Number(btn.dataset.players);localStorage.setItem('ludoArenaPlayerCount',selectedPlayers);updatePlayerPick();}));
updatePlayerPick();
function updateGameLinks(){document.querySelectorAll('a[href^="game.html?mode="]').forEach(a=>{const mode=a.href.includes('mode=computer')?'computer':'local';a.href=`game.html?mode=${mode}&players=${selectedPlayers}`;});}
updateGameLinks();document.querySelectorAll('.player-pick').forEach(btn=>btn.addEventListener('click',updateGameLinks));
document.getElementById('onlineInfoBtn')?.addEventListener('click',()=>showToast('Online rooms will be enabled after the multiplayer server is connected.'));
document.getElementById('addCoinsBtn')?.addEventListener('click',()=>showToast('Daily rewards and coin wallet are planned for a future stage.'));
