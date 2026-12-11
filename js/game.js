(function () {
  'use strict';

  const Engine = window.LudoEngine;
  const Storage = window.LudoStorage;
  const Audio = window.LudoAudio;

  const DICE_GLYPHS = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
  const TIPS = [
    'Tip: Roll a 6 to bring a token out of your Home Base.',
    'Tip: Tokens on ★ star squares and colored start squares cannot be captured!',
    'Tip: Capturing an opponent or reaching Center Home grants a bonus roll.',
    'Tip: Rolling three 6s in a row forfeits your turn.',
    'Tip: Press Space or Enter anytime to roll the dice on your turn.'
  ];

  const board = document.getElementById('ludoBoard');
  const diceFace = document.getElementById('diceFace');
  const rollBtn = document.getElementById('rollBtn');
  const message = document.getElementById('gameMessage');
  const fxOverlay = document.getElementById('fxOverlay');
  const playerCountSelect = document.getElementById('playerCount');

  const params = new URLSearchParams(location.search);
  const computerMode = params.get('mode') === 'computer';
  let playerCount = Number(params.get('players')) || Storage.getPlayerCount() || 4;
  if (![2, 3, 4].includes(playerCount)) playerCount = 4;

  let state = null;
  let cells = {};
  let rolling = false;
  let animating = false;
  let botThinking = false;
  let turnSeconds = 10;
  let turnInterval = null;
  let botTimeout = null;
  let visualOverride = null;
  let matchRecorded = false;
  let tipIndex = 0;

  function cellKey(r, c) {
    return `${r}-${c}`;
  }

  function refreshWalletHeader() {
    const stats = Storage.getStats();
    const coinEl = document.getElementById('coinBalance');
    const gemEl = document.getElementById('gemBalance');
    if (coinEl) coinEl.textContent = stats.coins.toLocaleString();
    if (gemEl) gemEl.textContent = stats.gems.toLocaleString();
  }

  function updateModeBadge() {
    const badge = document.getElementById('modeBadge');
    if (badge) {
      badge.innerHTML = computerMode ? '<i></i> VS COMPUTER' : '<i></i> LOCAL PASS &amp; PLAY';
    }
  }

  function updateTipBanner() {
    const banner = document.getElementById('tipBanner');
    if (!banner) return;
    const settings = Storage.getSettings();
    if (!settings.showTips) {
      banner.hidden = true;
      return;
    }
    banner.hidden = false;
    banner.textContent = TIPS[tipIndex % TIPS.length];
    tipIndex += 1;
  }

  function showCallout(text) {
    if (!fxOverlay) return;
    const el = document.createElement('div');
    el.className = 'fx-callout';
    el.textContent = text;
    fxOverlay.innerHTML = '';
    fxOverlay.appendChild(el);
    setTimeout(() => {
      if (el.parentNode === fxOverlay) fxOverlay.removeChild(el);
    }, 1050);
  }

  function buildBoard() {
    board.innerHTML = '';
    cells = {};

    for (let r = 0; r < 15; r++) {
      for (let c = 0; c < 15; c++) {
        const el = document.createElement('div');
        el.className = 'cell';
        el.style.gridRow = r + 1;
        el.style.gridColumn = c + 1;
        board.appendChild(el);
        cells[cellKey(r, c)] = el;
      }
    }

    Engine.TRACK.forEach(([r, c], i) => {
      const el = cells[cellKey(r, c)];
      el.classList.add('track');
      if (Engine.SAFE.includes(i)) el.classList.add('safe');
      if (Engine.START_SQUARES[i]) el.classList.add(`start-${Engine.START_SQUARES[i]}`);
    });

    Engine.COLORS.forEach(color => {
      color.lane.forEach(([r, c]) => {
        cells[cellKey(r, c)].classList.add(`lane-${color.id}`);
      });

      const base = document.createElement('div');
      base.className = `base ${color.id}`;
      const inner = document.createElement('div');
      inner.className = 'base-inner';

      color.home.forEach((_, idx) => {
        const spot = document.createElement('div');
        spot.className = 'home-spot';
        spot.dataset.home = `${color.id}:${idx}`;
        inner.appendChild(spot);
      });

      base.appendChild(inner);
      board.appendChild(base);
    });

    const center = document.createElement('div');
    center.className = 'center-home';
    board.appendChild(center);

    renderTokens();
  }

  function renderTokens() {
    document.querySelectorAll('.home-spot').forEach(s => { s.innerHTML = ''; });
    Object.values(cells).forEach(c => {
      c.querySelectorAll('.token-stack').forEach(x => x.remove());
    });
    const center = document.querySelector('.center-home');
    if (center) center.innerHTML = '';

    const currentPlayer = state.players[state.current];

    state.players.forEach((p, pi) => {
      p.tokens.forEach((actualProgress, ti) => {
        const isOverridden = visualOverride && visualOverride.pi === pi && visualOverride.ti === ti;
        const progress = isOverridden ? visualOverride.progress : actualProgress;

        const token = document.createElement('button');
        token.type = 'button';
        token.className = `token ${p.id}`;
        token.textContent = ti + 1;
        token.title = `${p.displayName} token ${ti + 1}`;
        token.setAttribute('aria-label', `${p.displayName} token ${ti + 1}`);

        if (isOverridden) {
          token.classList.add('hopping');
        }

        const isMovable = (
          !animating &&
          !rolling &&
          !state.matchOver &&
          state.dice !== null &&
          pi === state.current &&
          !p.bot &&
          !botThinking &&
          Engine.canMove(p, actualProgress, state.dice)
        );

        if (isMovable) token.classList.add('selectable');
        token.disabled = !isMovable;
        token.addEventListener('click', () => handleTokenSelection(pi, ti));

        if (progress === -1) {
          const spot = document.querySelector(`.home-spot[data-home="${p.id}:${ti}"]`);
          if (spot) spot.appendChild(token);
        } else if (progress >= Engine.FINISH_PROGRESS) {
          if (center) {
            token.style.width = '22%';
            token.style.height = '22%';
            center.appendChild(token);
          }
        } else {
          const pos = Engine.tokenPosition(p, progress);
          if (pos) {
            const cell = cells[cellKey(pos[0], pos[1])];
            let stack = cell.querySelector('.token-stack');
            if (!stack) {
              stack = document.createElement('div');
              stack.className = 'token-stack';
              cell.appendChild(stack);
            }
            stack.appendChild(token);
            if (stack.children.length > 1) stack.classList.add('multi');
          }
        }
      });
    });

    updatePanels();
    rollBtn.classList.toggle(
      'ready',
      !rolling && !animating && !state.matchOver && state.dice === null && !currentPlayer.bot
    );
  }

  function renderSeats() {
    const top = document.getElementById('seatTop');
    const bottom = document.getElementById('seatBottom');
    const avatars = { red: '👩🏻', green: '👨🏻', yellow: '👨🏼', blue: '👩🏼' };

    function seatMarkup(id) {
      const pl = state.players.find(x => x.id === id);
      if (!pl) return '<div class="seat inactive"></div>';
      const active = state.players.indexOf(pl) === state.current && !state.matchOver;
      const count = pl.tokens.filter(t => t === Engine.FINISH_PROGRESS).length;
      return `
        <div class="seat ${id} ${active ? 'active' : ''} ${pl.bot ? 'bot-seat' : ''}">
          <div class="avatar">${avatars[id]}</div>
          <div class="seat-info">
            <b>${pl.displayName}</b>
            <small>★ ${count}/4 · ⚔ ${pl.captures}</small>
          </div>
        </div>`;
    }

    if (state.players.length === 2) {
      top.innerHTML = seatMarkup('yellow') + seatMarkup('blue');
      bottom.innerHTML = seatMarkup('red') + '<div class="seat inactive"></div>';
    } else if (state.players.length === 3) {
      top.innerHTML = seatMarkup('blue') + seatMarkup('yellow');
      bottom.innerHTML = seatMarkup('red') + seatMarkup('green');
    } else {
      top.innerHTML = seatMarkup('blue') + seatMarkup('yellow');
      bottom.innerHTML = seatMarkup('red') + seatMarkup('green');
    }
  }

  function updatePanels() {
    const p = state.players[state.current];
    document.getElementById('turnName').textContent = p.displayName;
    document.getElementById('turnDot').className = `turn-dot ${p.id}`;
    document.getElementById('turnStatus').textContent = state.matchOver
      ? 'Match complete'
      : (state.dice === null ? 'Roll the dice' : 'Select a token');
    document.getElementById('playerCountLabel').textContent = `${state.players.length} IN MATCH`;
    document.getElementById('playerList').innerHTML = state.players.map(pl => `<div>${pl.displayName}</div>`).join('');
    renderSeats();
  }

  function clearTimers() {
    if (turnInterval) {
      clearInterval(turnInterval);
      turnInterval = null;
    }
    if (botTimeout) {
      clearTimeout(botTimeout);
      botTimeout = null;
    }
  }

  function updateTurnClock(configuredMax) {
    const value = document.getElementById('timerValue');
    const bar = document.getElementById('timerBar');
    const clock = document.getElementById('turnClock');
    const label = document.getElementById('takeoverLabel');

    if (configuredMax <= 0) {
      if (value) value.textContent = 'OFF';
      if (bar) bar.style.width = '100%';
      if (clock) clock.classList.remove('warning');
      if (label) label.textContent = 'Turn timer is disabled in settings.';
      return;
    }

    if (value) value.textContent = `${turnSeconds}s`;
    if (bar) bar.style.width = `${Math.max(0, (turnSeconds / configuredMax) * 100)}%`;
    if (clock) clock.classList.toggle('warning', turnSeconds <= 3);
    if (label) {
      label.textContent = `${configuredMax}s per turn · Arena Bot takeover if time expires`;
    }
  }

  function startTurnTimer() {
    clearTimers();
    if (state.matchOver) return;

    const settings = Storage.getSettings();
    const maxSec = Number(settings.turnTimerSeconds);
    turnSeconds = maxSec > 0 ? maxSec : 0;
    updateTurnClock(maxSec);

    const p = state.players[state.current];
    if (p.bot) {
      rollBtn.disabled = true;
      botTimeout = setTimeout(() => {
        if (state.players[state.current]?.bot && !state.matchOver) {
          runBotTurn();
        }
      }, 650);
      return;
    }

    rollBtn.disabled = state.dice !== null;

    if (maxSec > 0) {
      turnInterval = setInterval(() => {
        if (rolling || animating || state.matchOver) return;
        turnSeconds -= 1;
        updateTurnClock(maxSec);
        if (turnSeconds <= 3 && turnSeconds > 0) {
          Audio.playWarning();
        }
        if (turnSeconds <= 0) {
          clearTimers();
          if (!p.bot) {
            p.bot = true;
            p.displayName = `${p.name} Bot`;
            message.textContent = `${p.name} timed out — Arena Bot took over this seat!`;
            showCallout('BOT TAKEOVER');
            renderTokens();
          }
          runBotTurn();
        }
      }, 1000);
    }
  }

  function rollAnimatedDice(onLanded) {
    rolling = true;
    rollBtn.disabled = true;
    rollBtn.classList.add('rolling');
    let ticks = 0;

    const timer = setInterval(() => {
      diceFace.textContent = DICE_GLYPHS[1 + Math.floor(Math.random() * 6)];
      Audio.playDiceTick();
      ticks += 1;
      if (ticks >= 9) {
        clearInterval(timer);
        rolling = false;
        rollBtn.classList.remove('rolling');
        const rolled = 1 + Math.floor(Math.random() * 6);
        diceFace.textContent = DICE_GLYPHS[rolled];
        Audio.playDiceLand(rolled);
        onLanded(rolled);
      }
    }, 65);
  }

  function handleHumanRoll() {
    if (rolling || animating || state.matchOver || state.dice !== null || botThinking) return;
    if (state.players[state.current]?.bot) return;

    rollAnimatedDice(rolled => {
      const p = state.players[state.current];
      const res = Engine.applyRoll(state, rolled);

      if (res.threeSixesPenalty) {
        Audio.playPenalty();
        showCallout('TRIPLE 6! PASS');
        message.textContent = `${p.displayName} rolled three 6s in a row! Turn forfeited.`;
        clearTimers();
        setTimeout(() => {
          Engine.advanceTurn(state);
          onTurnChanged();
        }, 1150);
        return;
      }

      if (res.autoPass) {
        message.textContent = `${p.displayName} rolled ${rolled}. No valid move — passing turn.`;
        clearTimers();
        setTimeout(() => {
          Engine.advanceTurn(state);
          onTurnChanged();
        }, 950);
        return;
      }

      message.textContent = `${p.displayName} rolled ${rolled}. Choose a glowing token!`;
      document.getElementById('diceHint').textContent = 'PICK TOKEN';
      renderTokens();

      if (Storage.getSettings().autoMoveSingle && res.validMoves.length === 1) {
        setTimeout(() => {
          if (!animating && state.dice !== null && !state.players[state.current]?.bot) {
            handleTokenSelection(state.current, res.validMoves[0]);
          }
        }, 360);
      }
    });
  }

  function handleTokenSelection(pi, ti) {
    if (animating || rolling || state.matchOver) return;
    if (pi !== state.current || state.dice === null) return;
    if (state.players[pi]?.bot && !botThinking) return;

    const player = state.players[pi];
    const oldProgress = player.tokens[ti];
    if (!Engine.canMove(player, oldProgress, state.dice)) return;

    const newProgress = oldProgress === -1 ? 0 : oldProgress + state.dice;
    const path = Engine.getStepPath(oldProgress, newProgress);

    animating = true;
    clearTimers();
    rollBtn.disabled = true;

    let stepIdx = 0;
    function stepNext() {
      if (stepIdx < path.length) {
        visualOverride = { pi, ti, progress: path[stepIdx] };
        Audio.playHop(stepIdx);
        renderTokens();
        stepIdx += 1;
        setTimeout(stepNext, path.length === 1 ? 150 : 105);
      } else {
        visualOverride = null;
        animating = false;
        finalizeMove(pi, ti);
      }
    }

    stepNext();
  }

  function finalizeMove(pi, ti) {
    const p = state.players[pi];
    const res = Engine.executeMove(state, ti);
    if (!res.ok) {
      renderTokens();
      return;
    }

    if (res.captured.length > 0) {
      Audio.playCapture();
      board.classList.add('shake');
      setTimeout(() => board.classList.remove('shake'), 350);
      showCallout('CAPTURE! +ROLL');
      const victims = res.captured.map(c => c.playerName).join(', ');
      message.textContent = `${p.displayName} captured ${victoms}! Bonus turn earned!`;
    } else if (res.reachedFinish && !res.won) {
      Audio.playHome();
      showCallout('HOME! +ROLL');
      message.textContent = `${p.displayName} reached Center Home! Bonus turn earned!`;
    } else if (res.landedSafe) {
      Audio.playSafe();
      message.textContent = `${p.displayName} landed safely on a ★ square.`;
    }

    renderTokens();

    if (res.won) {
      handleMatchVictory(p);
      return;
    }

    botThinking = false;
    if (res.bonusTurn) {
      if (!res.captured.length && !res.reachedFinish) {
        message.textContent = `${p.displayName} rolled a 6 — bonus turn!`;
      }
      document.getElementById('diceHint').textContent = 'EXTRA TURN';
      rollBtn.disabled = Boolean(p.bot);
      startTurnTimer();
    } else {
      onTurnChanged();
    }
  }

  function onTurnChanged() {
    botThinking = false;
    const next = state.players[state.current];
    diceFace.textContent = '⚄';
    document.getElementById('diceHint').textContent = next.bot ? 'BOT TURN' : 'TAP DICE';
    message.textContent = next.bot
      ? `${next.displayName} is thinking…`
      : `${next.displayName}'s turn. Roll the dice!`;
    rollBtn.disabled = Boolean(next.bot);
    updateTipBanner();
    renderTokens();
    startTurnTimer();
  }

  function runBotTurn() {
    if (botThinking || animating || rolling || state.matchOver) return;
    botThinking = true;
    clearTimers();
    rollBtn.disabled = true;
    document.getElementById('diceHint').textContent = 'BOT TURN';
    const p = state.players[state.current];
    message.textContent = `${p.displayName} is rolling…`;

    rollAnimatedDice(rolled => {
      const res = Engine.applyRoll(state, rolled);

      if (res.threeSixesPenalty) {
        Audio.playPenalty();
        showCallout('TRIPLE 6! PASS');
        message.textContent = `${p.displayName} rolled three 6s! Turn forfeited.`;
        setTimeout(() => {
          botThinking = false;
          Engine.advanceTurn(state);
          onTurnChanged();
        }, 1050);
        return;
      }

      if (res.autoPass) {
        message.textContent = `${p.displayName} rolled ${rolled}. No valid moves.`;
        setTimeout(() => {
          botThinking = false;
          Engine.advanceTurn(state);
          onTurnChanged();
        }, 900);
        return;
      }

      const bestToken = Engine.chooseBestMove(state, res.validMoves);
      message.textContent = `${p.displayName} rolled ${rolled} and moves token ${bestToken + 1}.`;
      setTimeout(() => {
        handleTokenSelection(state.current, bestToken);
      }, 450);
    });
  }

  function spawnConfetti() {
    const container = document.getElementById('confettiBurst');
    if (!container) return;
    container.innerHTML = '';
    const colors = ['#ff5146', '#27e66e', '#ffdc27', '#37b8ff', '#ffd34d', '#ffffff'];
    for (let i = 0; i < 28; i++) {
      const piece = document.createElement('span');
      piece.className = 'confetti-piece';
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.background = colors[i % colors.length];
      piece.style.animationDelay = `${Math.random() * 1.4}s`;
      piece.style.animationDuration = `${1.6 + Math.random() * 1.4}s`;
      container.appendChild(piece);
    }
  }

  function handleMatchVictory(winnerPlayer) {
    clearTimers();
    botThinking = false;
    rollBtn.disabled = true;
    Audio.playWin();
    document.getElementById('turnStatus').textContent = 'MATCH WINNER';
    document.getElementById('diceHint').textContent = 'FINISHED';
    message.textContent = `🏆 ${winnerPlayer.displayName} wins the match!`;

    const humanWon = !winnerPlayer.bot && state.players.indexOf(winnerPlayer) === 0;
    const humanCaptures = state.players[0].captures;
    let rewardText = '+30 🪙';

    if (!matchRecorded) {
      matchRecorded = true;
      const outcome = Storage.recordMatchResult({
        won: humanWon,
        captures: humanCaptures,
        mode: computerMode ? 'computer' : 'local',
        playerCount: state.players.length,
        winnerName: winnerPlayer.displayName,
        turns: state.turnCount
      });
      rewardText = outcome.gemReward > 0
        ? `+${outcome.coinReward} 🪙 +${outcome.gemReward} 💎`
        : `+${outcome.coinReward} 🪙`;
      refreshWalletHeader();
    }

    document.getElementById('victoryTitle').textContent = `${winnerPlayer.displayName} Wins!`;
    document.getElementById('victorySub').textContent = `${winnerPlayer.name} completed all 4 tokens in ${state.turnCount} rolls.`;
    document.getElementById('vCaptures').textContent = String(winnerPlayer.captures);
    document.getElementById('vTurns').textContent = String(state.turnCount);
    document.getElementById('vReward').textContent = rewardText;

    spawnConfetti();
    document.getElementById('victoryModal').hidden = false;
  }

  function initModals() {
    const settingsModal = document.getElementById('gameSettingsModal');
    const rulesModal = document.getElementById('gameRulesModal');
    const victoryModal = document.getElementById('victoryModal');

    function syncSettingsUI() {
      const s = Storage.getSettings();
      document.getElementById('gSetSound').checked = s.soundEffects;
      document.getElementById('gSetVibration').checked = s.vibration;
      document.getElementById('gSetTips').checked = s.showTips;
      document.getElementById('gSetAutoMove').checked = s.autoMoveSingle;
      document.getElementById('gSetTimer').value = String(s.turnTimerSeconds);
    }

    document.getElementById('gameSettingsBtn')?.addEventListener('click', () => {
      syncSettingsUI();
      settingsModal.hidden = false;
    });
    document.getElementById('closeSettingsBtn')?.addEventListener('click', () => {
      settingsModal.hidden = true;
    });
    settingsModal?.addEventListener('click', e => {
      if (e.target === settingsModal) settingsModal.hidden = true;
    });

    document.getElementById('gSetSound')?.addEventListener('change', e => {
      Storage.saveSettings({ soundEffects: e.target.checked });
    });
    document.getElementById('gSetVibration')?.addEventListener('change', e => {
      Storage.saveSettings({ vibration: e.target.checked });
    });
    document.getElementById('gSetTips')?.addEventListener('change', e => {
      Storage.saveSettings({ showTips: e.target.checked });
      updateTipBanner();
    });
    document.getElementById('gSetAutoMove')?.addEventListener('change', e => {
      Storage.saveSettings({ autoMoveSingle: e.target.checked });
    });
    document.getElementById('gSetTimer')?.addEventListener('change', e => {
      Storage.saveSettings({ turnTimerSeconds: Number(e.target.value) });
      startTurnTimer();
    });

    document.getElementById('gameRulesBtn')?.addEventListener('click', () => {
      rulesModal.hidden = false;
    });
    document.getElementById('closeGameRulesBtn')?.addEventListener('click', () => {
      rulesModal.hidden = true;
    });
    rulesModal?.addEventListener('click', e => {
      if (e.target === rulesModal) rulesModal.hidden = true;
    });

    document.getElementById('modalRestartBtn')?.addEventListener('click', () => {
      settingsModal.hidden = true;
      newGame();
    });
    document.getElementById('playAgainBtn')?.addEventListener('click', () => {
      victoryModal.hidden = true;
      newGame();
    });
  }

  function newGame() {
    clearTimers();
    rolling = false;
    animating = false;
    botThinking = false;
    visualOverride = null;
    matchRecorded = false;

    playerCount = Number(playerCountSelect.value);
    Storage.setPlayerCount(playerCount);
    const session = Storage.getSession();

    state = Engine.createMatchState({
      playerCount,
      computerMode,
      humanName: session?.username || 'Player'
    });

    document.getElementById('victoryModal').hidden = true;
    buildBoard();
    diceFace.textContent = '⚄';
    rollBtn.disabled = false;
    document.getElementById('diceHint').textContent = 'TAP TO ROLL';
    message.textContent = `${state.players[0].displayName}'s turn. Roll the dice!`;
    updateModeBadge();
    refreshWalletHeader();
    updateTipBanner();
    startTurnTimer();
  }

  rollBtn.addEventListener('click', handleHumanRoll);
  document.getElementById('newGameBtn').addEventListener('click', newGame);
  playerCountSelect.addEventListener('change', newGame);

  document.addEventListener('keydown', e => {
    if (e.code === 'Space' || e.code === 'Enter') {
      const anyModalOpen = !document.getElementById('gameSettingsModal').hidden ||
        !document.getElementById('gameRulesModal').hidden ||
        !document.getElementById('victoryModal').hidden;
      if (!anyModalOpen && document.activeElement?.tagName !== 'SELECT') {
        e.preventDefault();
        handleHumanRoll();
      }
    }
  });

  playerCountSelect.value = String(playerCount);
  initModals();
  newGame();
}());
