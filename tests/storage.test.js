const test = require('node:test');
const assert = require('node:assert/strict');
const Storage = require('../js/storage.js');

test('Guest session, settings persistence, daily reward, and match stats', () => {
  const guest = Storage.loginAsGuest();
  assert.equal(guest.username, 'Guest Player');
  assert.equal(Storage.getSession().isGuest, true);

  const updated = Storage.saveSettings({ soundEffects: false, turnTimerSeconds: 15 });
  assert.equal(updated.soundEffects, false);
  assert.equal(updated.turnTimerSeconds, 15);
  assert.equal(Storage.getSettings().turnTimerSeconds, 15);

  const daily1 = Storage.claimDailyReward();
  assert.equal(daily1.claimed, true);
  assert.equal(daily1.coins, 350);

  const daily2 = Storage.claimDailyReward();
  assert.equal(daily2.claimed, false);

  const res = Storage.recordMatchResult({
    won: true,
    captures: 3,
    mode: 'computer',
    playerCount: 4,
    winnerName: 'Guest Player (Ruby)',
    turns: 42
  });
  assert.equal(res.coinReward, 150);
  assert.equal(res.gemReward, 5);
  assert.equal(res.stats.wins, 1);
  assert.equal(res.stats.matches, 1);
  assert.equal(res.stats.captures, 3);
  assert.equal(res.stats.coins, 500);
  assert.equal(res.stats.history.length, 1);
});
