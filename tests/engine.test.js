import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, DamageCalculator, UnitEntity } from '../src/engine.js';

test('headless match completes waves without exceptions', () => {
  const g = new Game({ builder:'ghost', waves:1 });
  assert.ok(g.commands.CmdPlaceTower(2, 3, 0));
  assert.ok(g.commands.CmdStartWave());
  for(let i = 0; i < 1600; i++) g.update(0.05);
  assert.ok(g.wave >= 2 || g.over, 'the simulation must advance past wave 1');
});

test('shields absorb damage before HP (single-player parity)', () => {
  const g = new Game({ builder:'ghost' });
  const target = new UnitEntity({ hp:100, shield:40, maxShield:40, armor:'Unarmored' });
  const source = new UnitEntity({ dmgType:'Normal', owner:'player' });
  const expected = DamageCalculator.calculate(100, 'Normal', 'Unarmored');
  const absorbed = Math.min(40, expected);
  g.damage(target, 100, source, g.lanes.player, 'player', true);
  assert.equal(target.shield, 40 - absorbed);
  assert.ok(Math.abs(target.hp - (100 - (expected - absorbed))) < 1e-6);
});

test('leaked creeps feed enemy income (hourglass)', () => {
  const g = new Game({ builder:'ghost' });
  g.enemyIncome = 0;
  const creep = {
    x:70, y:300, color:'#fff', role:'attacker', kind:'creep',
    bounty:20, leaked:true, owner:'enemy',
    lastAttacker:{ owner:'player' }, summonOnKill:0, dead:true
  };
  g.onDeath(creep, g.lanes.player);
  assert.equal(g.enemyIncome, 5);
});

test('summon ability fires on death even when the unit is marked dead', () => {
  const g = new Game({ builder:'ghost' });
  const before = g.lanes.player.units.length;
  const u = {
    x:200, y:300, color:'#fff', role:'defender', owner:'player', kind:'fighter',
    bounty:0, summonOnKill:1, dead:true, hp:0
  };
  g.onDeath(u, g.lanes.player);
  assert.equal(g.lanes.player.units.length, before + 1);
});

test('grid ranges are converted to pixels for targeting', () => {
  const g = new Game({ builder:'ghost' });
  const fighter = new UnitEntity({ role:'defender', owner:'player', x:400, y:300, range:5 });
  const foe = new UnitEntity({ role:'attacker', owner:'enemy', x:540, y:300, hp:100 });
  const target = g.findTarget(fighter, [foe]);
  assert.equal(target, foe, 'a hostile 140px away is within 5 cells (200px)');
});

test('finish() is idempotent', () => {
  const g = new Game({ builder:'ghost' });
  const eventsBefore = g.events.length;
  g.finish(true); g.finish(false);
  assert.equal(g.over, true);
  assert.equal(g.events.length, eventsBefore + 2); // phase + gameOver, emitted once
});
