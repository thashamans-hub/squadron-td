import test from 'node:test';
import assert from 'node:assert/strict';
import { Ladder, MatchArchive } from '../src/ladder.js';

const match = (id, winner, overrides={}) => ({
  id, winner, at:1000,
  teams:{
    A:[{id:'a1',name:'Alpha',bot:false},{id:'a2',name:'Ace',bot:false}],
    B:[{id:'b1',name:'Bravo',bot:false},{id:'b2',name:'Bolt',bot:false}]
  },
  ...overrides
});

test('Elo ratings move in opposite directions and are deduped per match', () => {
  const ladder = new Ladder();
  const first = ladder.record(match('m1','A'));
  assert.ok(first && first.delta > 0);
  assert.ok(ladder.get('a1').rating > 1000);
  assert.ok(ladder.get('b1').rating < 1000);
  assert.equal(ladder.record(match('m1','B')), null, 'same match id must not be rated twice');
  assert.equal(ladder.get('a1').games, 1);
});

test('ladder tracks wins, losses and streaks', () => {
  const ladder = new Ladder();
  ladder.record(match('m1','A'));
  ladder.record(match('m2','A'));
  ladder.record(match('m3','B'));
  const a = ladder.get('a1');
  assert.equal(a.wins, 2);
  assert.equal(a.losses, 1);
  assert.equal(a.streak, -1);
  assert.equal(a.games, 3);
  assert.equal(ladder.top(2).length, 2);
});

test('bot-only teams are not rated', () => {
  const ladder = new Ladder();
  const r = ladder.record(match('m1','A',{
    teams:{ A:[{id:'a1',name:'Alpha',bot:false}], B:[{id:'bot',name:'BOT',bot:true}] }
  }));
  assert.equal(r, null);
  assert.equal(ladder.entries.size, 0);
});

test('match archive keeps the newest matches and exposes metadata', () => {
  const archive = new MatchArchive(3);
  for(let i=0;i<5;i++) archive.add({ room:'R'+i, winner:'A', wave:i+1, players:[{id:'p'+i,name:'P'+i,team:'A'}] });
  assert.equal(archive.matches.length, 3);
  assert.equal(archive.recent(10).length, 3);
  assert.equal(archive.get('m1'), null, 'oldest matches are evicted');
  assert.ok(archive.get('m5'));
  assert.equal(archive.recent(1)[0].room, 'R4');
  assert.equal(archive.recent(1)[0].snapshot, undefined, 'list responses carry metadata only');
});
