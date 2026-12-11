(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.LudoEngine = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const TRACK_LENGTH = 52;
  const HOME_LANE_START = 51; // progress 0..50 on shared outer track; 51..55 on colored home lane
  const FINISH_PROGRESS = 56; // exact roll required to enter center home triangle

  const COLORS = [
    { id: 'red', name: 'Ruby', start: 0, home: [[1, 1], [1, 4], [4, 1], [4, 4]], lane: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]] },
    { id: 'green', name: 'Jade', start: 13, home: [[1, 10], [1, 13], [4, 10], [4, 13]], lane: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]] },
    { id: 'yellow', name: 'Amber', start: 26, home: [[10, 10], [10, 13], [13, 10], [13, 13]], lane: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]] },
    { id: 'blue', name: 'Azure', start: 39, home: [[10, 1], [10, 4], [13, 1], [13, 4]], lane: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]] }
  ];

  // Clockwise 52-cell outer loop on a 15x15 Ludo board
  const TRACK = [
    [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
    [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
    [0, 7], [0, 8],
    [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
    [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
    [7, 14], [8, 14],
    [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
    [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
    [14, 7], [14, 6],
    [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
    [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
    [7, 0], [6, 0]
  ];

  // 4 colored start squares (0, 13, 26, 39) + 4 star safe squares (8, 21, 34, 47)
  const SAFE = [0, 8, 13, 21, 26, 34, 39, 47];
  const START_SQUARES = { 0: 'red', 13: 'green', 26: 'yellow', 39: 'blue' };

  function makePlayer(color, index, isBot, customName) {
    return {
      ...color,
      seatIndex: index,
      displayName: customName || (isBot ? `${color.name} Bot` : color.name),
      tokens: [-1, -1, -1, -1],
      finished: 0,
      captures: 0,
      bot: Boolean(isBot)
    };
  }

  function createMatchState(options = {}) {
    const count = [2, 3, 4].includes(Number(options.playerCount)) ? Number(options.playerCount) : 4;
    const computerMode = Boolean(options.computerMode);
    const humanName = (options.humanName || '').trim();

    let colorSet;
    if (count === 2) {
      // Opposite corners (Red top-left vs Yellow bottom-right)
      colorSet = [COLORS[0], COLORS[2]];
    } else {
      colorSet = COLORS.slice(0, count);
    }

    const players = colorSet.map((color, idx) => {
      const isBot = computerMode && idx > 0;
      let label = null;
      if (idx === 0 && humanName && humanName !== 'Player') {
        label = `${humanName} (${color.name})`;
      }
      return makePlayer(color, idx, isBot, label);
    });

    return {
      players,
      playerCount: count,
      computerMode,
      current: 0,
      dice: null,
      winner: null,
      consecutiveSixes: 0,
      turnCount: 0,
      matchOver: false
    };
  }

  function canMove(player, progress, roll) {
    if (!Number.isInteger(roll) || roll < 1 || roll > 6) return false;
    if (progress === -1) return roll === 6;
    return progress >= 0 && progress + roll <= FINISH_PROGRESS;
  }

  function getValidMoves(player, roll) {
    if (!player) return [];
    const moves = [];
    for (let i = 0; i < player.tokens.length; i++) {
      if (canMove(player, player.tokens[i], roll)) {
        moves.push(i);
      }
    }
    return moves;
  }

  function getAbsoluteTrackIndex(player, progress) {
    if (progress < 0 || progress >= HOME_LANE_START) return null;
    return (player.start + progress) % TRACK_LENGTH;
  }

  function tokenPosition(player, progress) {
    if (progress === -1 || progress >= FINISH_PROGRESS) return null;
    if (progress >= HOME_LANE_START) {
      return player.lane[progress - HOME_LANE_START] || null;
    }
    return TRACK[(player.start + progress) % TRACK_LENGTH] || null;
  }

  function getStepPath(oldProgress, newProgress) {
    if (oldProgress === -1 && newProgress === 0) return [0];
    const path = [];
    for (let p = oldProgress + 1; p <= newProgress; p++) {
      path.push(p);
    }
    return path;
  }

  function applyRoll(state, roll) {
    if (!state || state.matchOver || state.winner) {
      return { ok: false, reason: 'match_over' };
    }
    if (!Number.isInteger(roll) || roll < 1 || roll > 6) {
      return { ok: false, reason: 'invalid_roll' };
    }

    const player = state.players[state.current];
    state.turnCount += 1;

    if (roll === 6) {
      state.consecutiveSixes += 1;
    } else {
      state.consecutiveSixes = 0;
    }

    if (state.consecutiveSixes >= 3) {
      state.consecutiveSixes = 0;
      state.dice = null;
      return {
        ok: true,
        roll,
        validMoves: [],
        threeSixesPenalty: true,
        autoPass: true
      };
    }

    state.dice = roll;
    const validMoves = getValidMoves(player, roll);
    return {
      ok: true,
      roll,
      validMoves,
      threeSixesPenalty: false,
      autoPass: validMoves.length === 0
    };
  }

  function advanceTurn(state) {
    if (!state || state.matchOver) return null;
    state.dice = null;
    state.consecutiveSixes = 0;
    state.current = (state.current + 1) % state.players.length;
    return state.players[state.current];
  }

  function executeMove(state, tokenIndex) {
    if (!state || state.matchOver || state.winner || state.dice === null) {
      return { ok: false, reason: 'invalid_state' };
    }

    const pi = state.current;
    const player = state.players[pi];
    const roll = state.dice;
    const oldProgress = player.tokens[tokenIndex];

    if (oldProgress === undefined || !canMove(player, oldProgress, roll)) {
      return { ok: false, reason: 'illegal_move' };
    }

    const newProgress = oldProgress === -1 ? 0 : oldProgress + roll;
    player.tokens[tokenIndex] = newProgress;

    const captured = [];
    let landedSafe = false;

    if (newProgress >= 0 && newProgress < HOME_LANE_START) {
      const abs = getAbsoluteTrackIndex(player, newProgress);
      landedSafe = SAFE.includes(abs);
      if (!landedSafe) {
        state.players.forEach((op, oi) => {
          if (oi === pi) return;
          op.tokens.forEach((v, oti) => {
            if (v >= 0 && v < HOME_LANE_START && getAbsoluteTrackIndex(op, v) === abs) {
              op.tokens[oti] = -1;
              player.captures += 1;
              captured.push({
                playerIndex: oi,
                playerName: op.displayName,
                colorId: op.id,
                tokenIndex: oti,
                absIndex: abs
              });
            }
          });
        });
      }
    }

    const reachedFinish = newProgress === FINISH_PROGRESS;
    if (reachedFinish) {
      player.finished = player.tokens.filter(v => v === FINISH_PROGRESS).length;
    }

    const won = player.tokens.every(v => v === FINISH_PROGRESS);
    if (won) {
      state.winner = player;
      state.matchOver = true;
      state.dice = null;
    } else {
      state.dice = null;
    }

    const bonusTurn = !won && (roll === 6 || captured.length > 0 || reachedFinish);
    if (!won && !bonusTurn) {
      advanceTurn(state);
    }

    return {
      ok: true,
      playerIndex: pi,
      tokenIndex,
      roll,
      oldProgress,
      newProgress,
      path: getStepPath(oldProgress, newProgress),
      captured,
      landedSafe,
      reachedFinish,
      won,
      bonusTurn,
      nextPlayerIndex: state.current
    };
  }

  function isSquareThreatened(state, playerIndex, absIndex) {
    if (absIndex === null || SAFE.includes(absIndex)) return false;
    for (let oi = 0; oi < state.players.length; oi++) {
      if (oi === playerIndex) continue;
      const op = state.players[oi];
      for (const v of op.tokens) {
        if (v < 0 || v >= HOME_LANE_START) continue;
        const opAbs = getAbsoluteTrackIndex(op, v);
        const dist = (absIndex - opAbs + TRACK_LENGTH) % TRACK_LENGTH;
        if (dist >= 1 && dist <= 6 && v + dist < HOME_LANE_START) {
          return true;
        }
      }
    }
    return false;
  }

  function chooseBestMove(state, validMoves) {
    if (!validMoves || validMoves.length === 0) return -1;
    if (validMoves.length === 1) return validMoves[0];

    const pi = state.current;
    const player = state.players[pi];
    const roll = state.dice;
    let bestToken = validMoves[0];
    let bestScore = -Infinity;

    for (const ti of validMoves) {
      const oldP = player.tokens[ti];
      const newP = oldP === -1 ? 0 : oldP + roll;
      let score = 0;

      // 1. Exact finish into center home
      if (newP === FINISH_PROGRESS) {
        score += 140;
      }

      // 2. Capture opponent on non-safe track square
      if (newP >= 0 && newP < HOME_LANE_START) {
        const newAbs = getAbsoluteTrackIndex(player, newP);
        if (!SAFE.includes(newAbs)) {
          let captureCount = 0;
          state.players.forEach((op, oi) => {
            if (oi === pi) return;
            op.tokens.forEach(v => {
              if (v >= 0 && v < HOME_LANE_START && getAbsoluteTrackIndex(op, v) === newAbs) {
                captureCount += 1;
              }
            });
          });
          score += captureCount * 110;
        } else {
          // 4. Safe square landing
          score += 45;
        }
      }

      // 3. Deploy token from base on 6
      if (oldP === -1 && newP === 0) {
        score += 75;
      }

      // 5. Enter protected home lane
      if (oldP < HOME_LANE_START && newP >= HOME_LANE_START && newP < FINISH_PROGRESS) {
        score += 60;
      }

      // 6. Threat avoidance
      const oldAbs = getAbsoluteTrackIndex(player, oldP);
      const newAbs = getAbsoluteTrackIndex(player, newP);
      const wasThreatened = oldAbs !== null && isSquareThreatened(state, pi, oldAbs);
      const willBeThreatened = newAbs !== null && isSquareThreatened(state, pi, newAbs);

      if (wasThreatened && !willBeThreatened) score += 30;
      if (oldAbs !== null && SAFE.includes(oldAbs) && willBeThreatened) score -= 25;
      if (!wasThreatened && willBeThreatened) score -= 18;

      // 7. Prefer advancing further tokens slightly
      score += Math.max(0, newP) * 0.4;

      if (score > bestScore) {
        bestScore = score;
        bestToken = ti;
      }
    }

    return bestToken;
  }

  return {
    TRACK_LENGTH,
    HOME_LANE_START,
    FINISH_PROGRESS,
    COLORS,
    TRACK,
    SAFE,
    START_SQUARES,
    createMatchState,
    canMove,
    getValidMoves,
    getAbsoluteTrackIndex,
    tokenPosition,
    getStepPath,
    applyRoll,
    advanceTurn,
    executeMove,
    chooseBestMove
  };
}));
