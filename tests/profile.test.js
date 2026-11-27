import test from 'node:test';
import assert from 'node:assert/strict';
import { ProfileManager, ACHIEVEMENTS } from '../src/profile.js';

class MemStorage {
  constructor(){ this.m = new Map(); }
  getItem(k){ return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k,v){ this.m.set(k, String(v)); }
  removeItem(k){ this.m.delete(k); }
}

test('career accumulates stats and unlocks achievements once', () => {
  const p = new ProfileManager(new MemStorage());
  const first = p.recordMatch({
    win:true, wave:12, kills:1200, leaks:0, damage:50000, income:120,
    builder:'ghost', difficulty:'brutal', mutators:['a','b','c'], mp:true
  });
  const ids = first.newly.map(a => a.id);
  for(const id of ['first-blood','survivor','untouchable','centurion','collector','tycoon','team-player','brutal-force'])
    assert.ok(ids.includes(id), `expected ${id} to unlock`);
  assert.equal(p.data.games, 1);
  assert.equal(p.data.bestWave, 12);
  assert.equal(p.winRate, 100);

  const second = p.recordMatch({ win:false, wave:3, kills:5, builder:'ghost' });
  assert.equal(second.newly.length, 0, 'already unlocked medals must not repeat');
  assert.equal(p.data.games, 2);
  assert.equal(p.winRate, 50);
  assert.equal(p.data.recent.length, 2);
});

test('career survives a reload and can be reset', () => {
  const storage = new MemStorage();
  const a = new ProfileManager(storage);
  a.recordMatch({ win:true, wave:1, kills:1, builder:'ghost' });
  const b = new ProfileManager(storage);
  assert.equal(b.data.games, 1);
  assert.equal(b.has('first-blood'), true);
  b.reset();
  assert.equal(b.data.games, 0);
  assert.equal(ACHIEVEMENTS.length >= 10, true);
});

test('storage failures degrade gracefully', () => {
  const broken = { getItem(){ throw new Error('denied'); }, setItem(){ throw new Error('denied'); }, removeItem(){ throw new Error('denied'); } };
  const p = new ProfileManager(broken);
  const r = p.recordMatch({ win:true, wave:5, kills:10, builder:'ghost' });
  assert.equal(r.newly.length > 0, true);
  assert.equal(p.data.games, 1);
});
