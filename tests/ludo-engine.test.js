const test = require('node:test');
const assert = require('node:assert/strict');
const Engine = require('../js/ludo-engine.js');

test('Board track geometry: 52 unique outer cells and aligned home lanes', () => {
  assert.equal(Engine.TRACK.length, 52);
  const seen = new Set(Engine.TRACK.map(([r, c]) => `${r}-${c}`));
  assert.equal(seen.size, 52, 'All 52 track coordinates must be unique');

  // Every player's progress 50 cell must be orthogonally adjacent (distance 1) to lane[0]
  Engine.COLORS.forEach(color => {
    const p50 = Engine.tokenPosition(color, 50);
    const lane0 = Engine.tokenPosition(color, 51);
    const manhattan = Math.abs(p50[0] - lane0[0]) + Math.abs(p50[1] - lane0[1]);
    assert.equal(manhattan, 1, `${color.id} progress 50 must be adjacent to lane[0]`);

    // Lane cells must walk strictly toward the center (7,7)
    const lane4 = Engine.tokenPosition(color, 55);
    const distToCenter = Math.abs(lane4[0] - 7) + Math.abs(lane4[1] - 7);
    assert.equal(distToCenter, 2, `${color.id} lane[4] should be 1 step from center border`);
  });
});

test('Match setup: 2-player uses opposite seats, computer mode marks opponents as bots', () => {
  const duel = Engine.createMatchState({ playerCount: 2, computerMode: true, humanName: 'Hamza' });
  assert.equal(duel.players.length, 2);
  assert.equal(duel.players[0].id, 'red');
  assert.equal(duel.players[1].id, 'yellow');
  assert.equal(duel.players[0].bot, false);
  assert.equal(duel.players[1].bot, true);
  assert.equal(duel.players[0].displayName, 'Hamza (Ruby)');

  const quad = Engine.createMatchState({ playerCount: 4, computerMode: false });
  assert.equal(quad.players.length, 4);
  assert.ok(quad.players.every(p => p.bot === false));
});

test('Deployment rule: base tokens (-1) can only deploy on roll of 6', () => {
  const state = Engine.createMatchState({ playerCount: 4 });
  for (let roll = 1; roll <= 5; roll++) {
    assert.deepEqual(Engine.getValidMoves(state.players[0], roll), []);
  }
  assert.deepEqual(Engine.getValidMoves(state.players[0], 6), [0, 1, 2, 3]);

  const rollRes = Engine.applyRoll(state, 6);
  assert.equal(rollRes.autoPass, false);
  const moveRes = Engine.executeMove(state, 0);
  assert.equal(moveRes.ok, true);
  assert.equal(moveRes.newProgress, 0);
  assert.equal(moveRes.bonusTurn, true, 'Rolling 6 grants a bonus turn');
  assert.equal(state.current, 0);
});

test('Exact finish rule: token cannot overshoot FINISH_PROGRESS (56)', () => {
  const state = Engine.createMatchState({ playerCount: 2 });
  state.players[0].tokens = [53, -1, -1, -1];

  assert.equal(Engine.canMove(state.players[0], 53, 4), false);
  assert.equal(Engine.canMove(state.players[0], 53, 3), true);

  Engine.applyRoll(state, 3);
  const res = Engine.executeMove(state, 0);
  assert.equal(res.reachedFinish, true);
  assert.equal(state.players[0].tokens[0], 56);
  assert.equal(res.bonusTurn, true, 'Reaching center home grants a bonus turn');
});

test('Capture mechanics: captures opponent on non-safe square and protects safe squares', () => {
  const state = Engine.createMatchState({ playerCount: 2 });
  // Red at progress 10 (abs 10, not safe). Yellow at progress 36 -> abs (26+36)%52 = 10.
  state.players[0].tokens = [5, -1, -1, -1];
  state.players[1].tokens = [36, 8, -1, -1]; // token 1 is at abs (26+8)%52 = 34 (SAFE)

  Engine.applyRoll(state, 5);
  const capRes = Engine.executeMove(state, 0);
  assert.equal(capRes.captured.length, 1);
  assert.equal(state.players[1].tokens[0], -1, 'Captured token returns to base');
  assert.equal(state.players[0].captures, 1);
  assert.equal(capRes.bonusTurn, true, 'Capture grants bonus turn');

  // Now test safe square protection at abs 34 (Red progress 34, Yellow progress 8)
  state.players[0].tokens = [30, -1, -1, -1];
  Engine.applyRoll(state, 4);
  const safeRes = Engine.executeMove(state, 0);
  assert.equal(safeRes.landedSafe, true);
  assert.equal(safeRes.captured.length, 0, 'Tokens on SAFE squares cannot be captured');
  assert.equal(state.players[1].tokens[1], 8);
});

test('Three consecutive 6s rule forfeits turn', () => {
  const state = Engine.createMatchState({ playerCount: 4 });
  state.players[0].tokens = [0, 10, -1, -1];

  const r1 = Engine.applyRoll(state, 6);
  assert.equal(r1.threeSixesPenalty, false);
  Engine.executeMove(state, 0);

  const r2 = Engine.applyRoll(state, 6);
  assert.equal(r2.threeSixesPenalty, false);
  Engine.executeMove(state, 0);

  const r3 = Engine.applyRoll(state, 6);
  assert.equal(r3.threeSixesPenalty, true);
  assert.equal(r3.autoPass, true);
  assert.equal(state.dice, null);
});

test('Win detection triggers when all 4 tokens reach 56', () => {
  const state = Engine.createMatchState({ playerCount: 2 });
  state.players[0].tokens = [56, 56, 56, 52];
  Engine.applyRoll(state, 4);
  const res = Engine.executeMove(state, 3);
  assert.equal(res.won, true);
  assert.equal(state.matchOver, true);
  assert.equal(state.winner.id, 'red');
  assert.equal(res.bonusTurn, false);
});

test('Smart AI chooses winning/capturing move over plain advance', () => {
  const state = Engine.createMatchState({ playerCount: 2, computerMode: true });
  state.current = 1; // Yellow bot
  // Token 0 can advance safely from 10->15; Token 1 can reach finish (51->56); Token 2 can capture Red at abs 4 (Yellow progress 30)
  state.players[0].tokens = [4, -1, -1, -1];
  state.players[1].tokens = [10, 51, 25, -1];

  Engine.applyRoll(state, 5);
  const valid = Engine.getValidMoves(state.players[1], 5);
  const best = Engine.chooseBestMove(state, valid);
  assert.equal(best, 1, 'Bot should prioritize finishing token 1 at 56');

  // Remove finish option; bot should pick capture (token 2: 25+5=30 -> abs (26+30)%52 = 4)
  state.players[1].tokens[1] = 56;
  const valid2 = Engine.getValidMoves(state.players[1], 5);
  const best2 = Engine.chooseBestMove(state, valid2);
  assert.equal(best2, 2, 'Bot should prioritize capturing opponent token');
});

test('Step-by-step path helper generates every intermediate square', () => {
  assert.deepEqual(Engine.getStepPath(-1, 0), [0]);
  assert.deepEqual(Engine.getStepPath(4, 9), [5, 6, 7, 8, 9]);
});
