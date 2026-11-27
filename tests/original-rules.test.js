import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/engine.js';
import { gasCapFor, orbCost } from '../src/data.js';

test('gas cap follows the wiki formula', () => {
  assert.equal(gasCapFor(1), 50);
  assert.equal(gasCapFor(10), 140);
  assert.equal(gasCapFor(11), 300);
  assert.equal(gasCapFor(20), 480);
  assert.equal(gasCapFor(21), 790);
  assert.equal(gasCapFor(31), Infinity);
});

test('three-ex mode doubles minerals and adds five supply', () => {
  const g = new Game({ builder:'ghost', waves:3 });
  assert.equal(g.minerals, 600);
  assert.equal(g.supplyMax, 15);
});

test('security-system orbs cost 80 + 10 per owned orb and grant +4 income', () => {
  const g = new Game({ builder:'ghost' });
  g.gas = 1000;
  assert.equal(orbCost('red',0), 80);
  assert.equal(orbCost('red',1), 90);
  const before = g.income;
  assert.equal(g.commands.CmdBuyOrb('red'), true);
  assert.equal(g.gas, 920);
  assert.equal(g.income, before + 4);
  assert.equal(g.lanes.player.ss.damageBonus, 12);
  assert.equal(g.commands.CmdBuyOrb('blue'), true);
  assert.equal(g.lanes.player.ss.maxShield, 350);
  assert.equal(g.commands.CmdBuyOrb('green'), true);
  assert.equal(g.lanes.player.ss.maxHp, 4000);
  assert.equal(g.lanes.player.ss.regen, 2);
});

test('veteran mode increases gas production', () => {
  const normal = new Game({ builder:'ghost' });
  const vet = new Game({ builder:'ghost', mutators:['veteran'] });
  for(const g of [normal,vet]){ g.commands.CmdBuyWorker(); g.gas=0; for(let i=0;i<20;i++) g.update(0.05); }
  assert.ok(vet.gas > normal.gas);
});
