import test from 'node:test';
import assert from 'node:assert/strict';
import { ProfileManager } from '../src/profile.js';

class MemStorage {
  constructor(){ this.m = new Map(); }
  getItem(k){ return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k,v){ this.m.set(k, String(v)); }
  removeItem(k){ this.m.delete(k); }
}

test('career exports and imports without losing stats', () => {
  const a = new ProfileManager(new MemStorage());
  a.recordMatch({ win:true, wave:14, kills:320, builder:'ghost', difficulty:'hard' });
  a.recordMatch({ win:false, wave:6, kills:80, builder:'nature' });

  const b = new ProfileManager(new MemStorage());
  b.importJSON(a.exportJSON());
  assert.equal(b.data.games, 2);
  assert.equal(b.data.bestWave, 14);
  assert.equal(b.has('first-blood'), true);
  assert.equal(b.builderStats.find(x => x.id === 'ghost').wins, 1);
  assert.equal(b.builderStats.find(x => x.id === 'nature').games, 1);
  assert.ok(b.medalProgress.percent > 0);
});

test('career import rejects foreign or malformed files', () => {
  const p = new ProfileManager(new MemStorage());
  assert.throws(() => p.importJSON('{"app":"other-app","version":1}'), /Not a Squadron TD/);
  assert.throws(() => p.importJSON('{"app":"squadron-td-career","version":99}'), /Unsupported/);
  assert.throws(() => p.importJSON('{"app":"squadron-td-career","version":1,"games":"many"}'), /Invalid field/);
  assert.equal(p.data.games, 0);
});

test('import sanitises unknown medals and trims history', () => {
  const p = new ProfileManager(new MemStorage());
  const raw = JSON.parse(p.exportJSON());
  raw.achievements = ['first-blood', 'not-a-real-medal'];
  raw.recent = Array.from({length:40}, (_,i) => ({ win:true, wave:i, builder:'ghost', at:i }));
  p.importJSON(raw);
  assert.deepEqual(p.data.achievements, ['first-blood']);
  assert.equal(p.data.recent.length, 10);
});
