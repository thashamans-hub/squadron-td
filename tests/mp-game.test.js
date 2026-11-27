import test from 'node:test';
import assert from 'node:assert/strict';
import { MPGame } from '../src/mp-game.js';
import { UnitEntity, DamageCalculator } from '../src/engine.js';

function startedGame(){
  const g = new MPGame();
  const a = g.addPlayer('Alpha','ghost');
  const b = g.addPlayer('Beta','ghost');
  g.start();
  return { g, a, b };
}

test('server tick never throws (gas accrual scope regression)', () => {
  const { g } = startedGame();
  for(let i = 0; i < 300; i++) g.tick(0.05);
  assert.ok(g.time > 10);
});

test('targeting command is applied and exposed in snapshots', () => {
  const { g, a } = startedGame();
  const r = g.cmd(a.id, 'target', { mode:'lowestHp' });
  assert.equal(r.ok, true);
  assert.equal(g.snapshot(a.id).players.find(p => p.id === a.id).targeting, 'lowestHp');
});

test('findTarget honours lowest-HP priority', () => {
  const { g, a } = startedGame();
  g.cmd(a.id, 'target', { mode:'lowestHp' });
  const u = new UnitEntity({ role:'defender', owner:a.id, team:a.team, x:400, y:300, range:6, targeting:'lowestHp' });
  const weak = new UnitEntity({ role:'attacker', owner:'enemy', team:'B', x:450, y:300, hp:20, maxHp:100 });
  const strong = new UnitEntity({ role:'attacker', owner:'enemy', team:'B', x:430, y:300, hp:200, maxHp:200 });
  assert.equal(g.findTarget(u, [strong, weak]), weak);
});

test('shields absorb before HP (multiplayer parity)', () => {
  const { g, a } = startedGame();
  const lane = g.lanes[a.id];
  const target = new UnitEntity({ hp:100, shield:40, maxShield:40, armor:'Unarmored' });
  const source = new UnitEntity({ dmgType:'Normal', owner:a.id, team:a.team });
  const expected = DamageCalculator.calculate(100, 'Normal', 'Unarmored');
  const absorbed = Math.min(40, expected);
  g.damage(target, 100, source, lane);
  assert.equal(target.shield, 40 - absorbed);
  assert.ok(Math.abs(target.hp - (100 - (expected - absorbed))) < 1e-6);
});

test('sends spawn in opponent lanes, not the sender lane', () => {
  const { g, a } = startedGame();
  a.board.gas = 5000;
  assert.equal(g.cmd(a.id, 'send', { index:0 }).ok, true);
  g.startCombat();
  const sends = g.spawnQueue.filter(s => s.kind === 'send');
  assert.ok(sends.length > 0);
  assert.ok(sends.every(s => g.lanes[s.lane].team !== a.team));
});

test('events are delivered per player, not consumed by the first poller', () => {
  const { g, a, b } = startedGame();
  g.emit('waveStart', { wave:1 });
  const first = g.snapshot(a.id).events;
  const second = g.snapshot(b.id).events;
  assert.ok(first.some(e => e.type === 'waveStart'));
  assert.ok(second.some(e => e.type === 'waveStart'));
  assert.equal(g.snapshot(a.id).events.some(e => e.type === 'waveStart'), false);
});
