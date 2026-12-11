(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.LudoStorage = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const USERS_KEY = 'ludoArenaDemoUsers';
  const SESSION_KEY = 'ludoArenaDemoSession';
  const PLAYER_COUNT_KEY = 'ludoArenaPlayerCount';
  const SETTINGS_KEY = 'ludoArenaSettings';
  const STATS_PREFIX = 'ludoArenaStats_';

  const DEFAULT_SETTINGS = {
    soundEffects: true,
    notifications: true,
    vibration: false,
    showTips: true,
    turnTimerSeconds: 10,
    autoMoveSingle: false
  };

  const DEFAULT_STATS = {
    coins: 250,
    gems: 100,
    wins: 0,
    matches: 0,
    captures: 0,
    streak: 0,
    bestStreak: 0,
    lastDailyDate: null,
    history: []
  };

  function getStore() {
    try {
      if (typeof localStorage !== 'undefined') return localStorage;
    } catch (_) {}
    if (!getStore._mem) {
      const map = new Map();
      getStore._mem = {
        getItem: k => (map.has(k) ? map.get(k) : null),
        setItem: (k, v) => map.set(k, String(v)),
        removeItem: k => map.delete(k)
      };
    }
    return getStore._mem;
  }

  function readJSON(key, fallback) {
    try {
      const raw = getStore().getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJSON(key, val) {
    try {
      getStore().setItem(key, JSON.stringify(val));
    } catch (_) {}
  }

  function getUsers() {
    const data = readJSON(USERS_KEY, []);
    return Array.isArray(data) ? data : [];
  }

  function saveUsers(users) {
    writeJSON(USERS_KEY, users);
  }

  function getSession() {
    return readJSON(SESSION_KEY, null);
  }

  function setSession(session) {
    writeJSON(SESSION_KEY, session);
  }

  function clearSession() {
    try {
      getStore().removeItem(SESSION_KEY);
    } catch (_) {}
  }

  function loginAsGuest() {
    const guest = {
      username: 'Guest Player',
      email: 'guest@ludoarena.local',
      isGuest: true
    };
    setSession(guest);
    return guest;
  }

  function getPlayerCount() {
    const n = Number(getStore().getItem(PLAYER_COUNT_KEY));
    return [2, 3, 4].includes(n) ? n : 4;
  }

  function setPlayerCount(count) {
    const n = [2, 3, 4].includes(Number(count)) ? Number(count) : 4;
    getStore().setItem(PLAYER_COUNT_KEY, String(n));
    return n;
  }

  function getSettings() {
    return { ...DEFAULT_SETTINGS, ...readJSON(SETTINGS_KEY, {}) };
  }

  function saveSettings(partial) {
    const next = { ...getSettings(), ...partial };
    writeJSON(SETTINGS_KEY, next);
    return next;
  }

  function statsKeyForCurrentUser() {
    const session = getSession();
    const id = session && session.email ? session.email.toLowerCase() : 'guest@ludoarena.local';
    return STATS_PREFIX + id;
  }

  function getStats() {
    const raw = readJSON(statsKeyForCurrentUser(), {});
    return {
      ...DEFAULT_STATS,
      ...raw,
      history: Array.isArray(raw.history) ? raw.history : []
    };
  }

  function saveStats(stats) {
    writeJSON(statsKeyForCurrentUser(), stats);
    return stats;
  }

  function getRankTitle(wins) {
    if (wins >= 20) return 'GRANDMASTER • LEVEL 5';
    if (wins >= 10) return 'ARENA CHAMPION • LEVEL 4';
    if (wins >= 5) return 'TACTICIAN • LEVEL 3';
    if (wins >= 1) return 'CHALLENGER • LEVEL 2';
    return 'ROOKIE • LEVEL 1';
  }

  function claimDailyReward() {
    const stats = getStats();
    const today = new Date().toISOString().slice(0, 10);
    if (stats.lastDailyDate === today) {
      return {
        claimed: false,
        coins: stats.coins,
        message: 'Daily reward already claimed today! Come back tomorrow or win a match for +150 coins.'
      };
    }
    stats.coins += 100;
    stats.gems += 10;
    stats.lastDailyDate = today;
    saveStats(stats);
    return {
      claimed: true,
      coins: stats.coins,
      gems: stats.gems,
      message: 'Daily bonus claimed: +100 Coins & +10 Gems!'
    };
  }

  function recordMatchResult({ won, captures = 0, mode = 'local', playerCount = 4, winnerName = 'Ruby', turns = 0 }) {
    const stats = getStats();
    const coinReward = won ? 150 : 30;
    const gemReward = won ? 5 : 0;

    stats.matches += 1;
    stats.captures += captures;
    stats.coins += coinReward;
    stats.gems += gemReward;

    if (won) {
      stats.wins += 1;
      stats.streak += 1;
      stats.bestStreak = Math.max(stats.bestStreak, stats.streak);
    } else {
      stats.streak = 0;
    }

    stats.history.unshift({
      date: new Date().toISOString(),
      mode,
      playerCount,
      won,
      winnerName,
      captures,
      turns,
      coinReward
    });
    stats.history = stats.history.slice(0, 10);

    saveStats(stats);
    return { stats, coinReward, gemReward };
  }

  return {
    USERS_KEY,
    SESSION_KEY,
    PLAYER_COUNT_KEY,
    SETTINGS_KEY,
    DEFAULT_SETTINGS,
    getUsers,
    saveUsers,
    getSession,
    setSession,
    clearSession,
    loginAsGuest,
    getPlayerCount,
    setPlayerCount,
    getSettings,
    saveSettings,
    getStats,
    saveStats,
    getRankTitle,
    claimDailyReward,
    recordMatchResult
  };
}));
