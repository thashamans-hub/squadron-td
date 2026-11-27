import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DAMAGE_TYPES, ARMOR_TYPES, BUILDERS, getWave, damageMultiplier } from '../src/data.js';
import { DamageCalculator } from '../src/engine.js';

test('exact six damage and six armor types', () => {
  assert.deepEqual(Object.keys(DAMAGE_TYPES), ['Piercing','Normal','Magic','Siege','Chaos','Spell']);
  // The wiki text says "6 types" but its table lists 7 (incl. Heroic).
  assert.equal(Object.keys(ARMOR_TYPES).length, 7);
  assert.equal(DAMAGE_TYPES.Piercing.mult.Light, 1.3);
  assert.equal(DAMAGE_TYPES.Normal.mult.Armored, 1.2);
  assert.equal(DAMAGE_TYPES.Magic.mult.Massive, 1.2);
  assert.equal(DAMAGE_TYPES.Siege.mult.Mechanical, 1.25);
  assert.equal(DAMAGE_TYPES.Chaos.mult.Light, 1);
  assert.equal(DAMAGE_TYPES.Spell.mult.Psionic, 0);
});

test('spell damage is exactly zero vs psionic', () => {
  assert.equal(damageMultiplier('Spell','Psionic'), 0);
  assert.equal(DamageCalculator.calculate(500,'Spell','Psionic'), 0);
  assert.ok(DamageCalculator.calculate(500,'Spell','Light') > 0);
});

test('endless waves stay deterministic and progress', () => {
  assert.equal(getWave(32).name, 'Crazed Sheep');
  assert.ok(getWave(40).hp > getWave(32).hp);
  assert.equal(getWave(5).name, 'Hoverlord');
});

test('wiki-accurate tower names and three-stage paths', () => {
  assert.equal(BUILDERS.length, 15);
  const ghost=BUILDERS.find(b=>b.id==='ghost');
  assert.equal(ghost.towers[0].name,'Spectre');
  assert.equal(ghost.towers[0].up,'Wraith');
  assert.equal(ghost.towers[0].up2Name,'Mercurial');
  assert.equal(ghost.towers[2].dmgType,'Spell');
  const nature=BUILDERS.find(b=>b.id==='nature');
  assert.equal(nature.towers[5].up,'Tree of Life');
  assert.equal(nature.towers[5].up2Name,'Tree of Knowledge');
  const celestial=BUILDERS.find(b=>b.id==='celestial');
  assert.equal(celestial.towers[5].up,'Theos');
  assert.ok(BUILDERS.some(b=>b.id==='taldarim'));
  assert.ok(BUILDERS.some(b=>b.id==='randomcustom'));
});
