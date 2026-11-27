import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/engine.js';
import { ReplayRecorder, Replay } from '../src/replay.js';

test('recorded frames round-trip through JSON and expose a renderer-safe view', () => {
  const g = new Game({ builder:'ghost' });
  g.commands.CmdPlaceTower(1, 2, 0);
  g.commands.CmdStartWave();
  const rec = new ReplayRecorder(g, 0.25);
  for(let i = 0; i < 40; i++){
    g.update(0.05);
    rec.sample(g, 0.05);
  }
  const json = JSON.parse(JSON.stringify(rec.toJSON()));
  const replay = Replay.fromJSON(json);
  assert.ok(replay.frames.length > 2);
  assert.ok(replay.duration > 0);
  const view = replay.view(replay.duration / 2);
  assert.ok(view.board.cell(0, 0), 'every grid cell must be safe to read');
  assert.equal(view.board.cell(0, 0).tower, null);
  assert.ok(view.lanes.player.ss);
  assert.ok(view.lanes.enemy.ss);
  assert.ok(Array.isArray(view.lanes.player.units));
  assert.ok(replay.markers().length >= 1);
});

test('frameAt returns the nearest frame at or before the requested time', () => {
  const g = new Game({ builder:'ghost' });
  const rec = new ReplayRecorder(g, 0.3);
  for(let i = 0; i < 12; i++){ g.update(0.05); rec.sample(g, 0.05); }
  const replay = Replay.fromJSON(rec.toJSON());
  assert.equal(replay.frameAt(-1), replay.frames[0]);
  assert.equal(replay.frameAt(999), replay.frames[replay.frames.length - 1]);
  assert.ok(replay.frameAt(0.31).t <= 0.31);
});
