(function () {
  'use strict';

  const storage = window.LudoStorage;
  const toast = document.getElementById('toast');

  function showToast(text) {
    if (!toast) return;
    toast.textContent = text;
    toast.classList.add('show');
    clearTimeout(window.toastTimer);
    window.toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
  }

  const session = storage.getSession();
  const name = session?.username || 'Player';
  const welcome = document.getElementById('welcomeName');
  if (welcome) welcome.textContent = name;
  const profile = document.getElementById('profileName');
  if (profile) profile.textContent = name;
  const badge = document.getElementById('sessionBadge');
  if (badge) badge.textContent = session?.isGuest ? 'GUEST DEMO' : 'ONLINE PLAYER';

  let selectedPlayers = storage.getPlayerCount();

  function updatePlayerPick() {
    document.querySelectorAll('.player-pick').forEach(btn => {
      btn.classList.toggle('selected', Number(btn.dataset.players) === selectedPlayers);
    });
    const hint = document.getElementById('setupHint');
    if (hint) {
      const label = selectedPlayers === 2 ? '2-player duel' : selectedPlayers === 3 ? '3-player trio' : '4-player classic';
      hint.textContent = `${label} selected. Play locally or face smart Arena Bots.`;
    }
    document.querySelectorAll('a[href^="game.html?mode="]').forEach(a => {
      const mode = a.href.includes('mode=computer') ? 'computer' : 'local';
      a.href = `game.html?mode=${mode}&players=${selectedPlayers}`;
    });
  }

  document.querySelectorAll('.player-pick').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedPlayers = storage.setPlayerCount(Number(btn.dataset.players));
      updatePlayerPick();
    });
  });
  updatePlayerPick();

  function renderProfileAndWallet() {
    const stats = storage.getStats();
    const coinEl = document.getElementById('coinBalance');
    const gemEl = document.getElementById('gemBalance');
    if (coinEl) coinEl.textContent = stats.coins.toLocaleString();
    if (gemEl) gemEl.textContent = stats.gems.toLocaleString();

    document.getElementById('statWins').textContent = stats.wins;
    document.getElementById('statMatches').textContent = stats.matches;
    const rate = stats.matches > 0 ? `${Math.round((stats.wins / stats.matches) * 100)}%` : '—';
    document.getElementById('statWinRate').textContent = rate;
    document.getElementById('profileRank').textContent = storage.getRankTitle(stats.wins);
    document.getElementById('capturesBadge').textContent = `${stats.captures} CAPTURES`;

    // Render dynamic leaderboard including player's live score
    const playerScore = stats.coins + stats.wins * 250 + stats.captures * 20;
    const rivals = [
      { avatar: '👑', name: 'Arena Champion', score: 12450, isMe: false },
      { avatar: '🦊', name: 'LuckyRoll', score: 9820, isMe: false },
      { avatar: '🐼', name: 'BlueKnight', score: 8670, isMe: false },
      { avatar: '♟', name: `${name} (You)`, score: playerScore, isMe: true }
    ].sort((a, b) => b.score - a.score).slice(0, 4);

    const lb = document.getElementById('leaderboardList');
    if (lb) {
      lb.innerHTML = rivals.map((r, idx) => `
        <div class="leader-row ${r.isMe ? 'is-me' : ''}">
          <b class="rank">0${idx + 1}</b>
          <span class="leader-avatar">${r.avatar}</span>
          <span class="leader-name">${r.name}</span>
          <b>${r.score.toLocaleString()}</b>
        </div>
      `).join('');
    }

    // Render match history
    const histEl = document.getElementById('matchHistoryList');
    if (histEl) {
      if (!stats.history.length) {
        histEl.innerHTML = `<p class="blue-hint">No matches played yet. Start a match to record your stats and earn coins!</p>`;
      } else {
        histEl.innerHTML = stats.history.slice(0, 5).map(item => {
          const when = new Date(item.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
          const modeLabel = item.mode === 'computer' ? 'vs Computer' : 'Local Pass & Play';
          return `
            <div class="history-row">
              <div>
                <b>${modeLabel} (${item.playerCount}P)</b>
                <div class="blue-hint" style="margin:2px 0 0">Winner: ${item.winnerName} · ${item.captures} captures · ${when}</div>
              </div>
              <span class="badge ${item.won ? 'win' : 'loss'}">${item.won ? `WIN +${item.coinReward}🪙` : `+${item.coinReward}🪙`}</span>
            </div>
          `;
        }).join('');
      }
    }
  }

  function initSettings() {
    const s = storage.getSettings();
    const soundEl = document.getElementById('setSound');
    const notifEl = document.getElementById('setNotif');
    const vibEl = document.getElementById('setVibration');
    const tipsEl = document.getElementById('setTips');
    const timerEl = document.getElementById('setTimer');

    if (soundEl) soundEl.checked = s.soundEffects;
    if (notifEl) notifEl.checked = s.notifications;
    if (vibEl) vibEl.checked = s.vibration;
    if (tipsEl) tipsEl.checked = s.showTips;
    if (timerEl) timerEl.value = String(s.turnTimerSeconds);

    const bindToggle = (el, key, label) => {
      if (!el) return;
      el.addEventListener('change', () => {
        storage.saveSettings({ [key]: el.checked });
        showToast(`${label} ${el.checked ? 'enabled' : 'disabled'}.`);
      });
    };

    bindToggle(soundEl, 'soundEffects', 'Sound effects');
    bindToggle(notifEl, 'notifications', 'Notifications');
    bindToggle(vibEl, 'vibration', 'Vibration');
    bindToggle(tipsEl, 'showTips', 'Game tips');

    if (timerEl) {
      timerEl.addEventListener('change', () => {
        const val = Number(timerEl.value);
        storage.saveSettings({ turnTimerSeconds: val });
        showToast(val > 0 ? `Turn timer set to ${val} seconds.` : 'Turn timer turned off.');
      });
    }
  }

  // Rules Modal
  const rulesModal = document.getElementById('rulesModal');
  const openRules = () => { if (rulesModal) rulesModal.hidden = false; };
  const closeRules = () => { if (rulesModal) rulesModal.hidden = true; };

  document.getElementById('rulesBtn')?.addEventListener('click', openRules);
  document.getElementById('heroRulesBtn')?.addEventListener('click', openRules);
  document.getElementById('closeRulesBtn')?.addEventListener('click', closeRules);
  rulesModal?.addEventListener('click', e => {
    if (e.target === rulesModal) closeRules();
  });

  document.getElementById('onlineInfoBtn')?.addEventListener('click', () => {
    showToast('Online rooms and private invite codes are designed for the upcoming Socket.IO server stage.');
  });

  document.getElementById('addCoinsBtn')?.addEventListener('click', () => {
    const res = storage.claimDailyReward();
    renderProfileAndWallet();
    showToast(res.message);
  });

  renderProfileAndWallet();
  initSettings();
}());
