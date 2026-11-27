/* ============================================================
   Tactical Replay - compact frame recorder + player.

   Frames are deliberately tiny (no functions, no references) so a whole
   match can be exported as JSON and replayed with the regular renderer.
   ============================================================ */

const MAX_FRAMES = 2400;

const compactUnits = units => (units || []).map(u => ({
  uid:u.uid, x:Math.round(u.x), y:Math.round(u.y),
  hp:Math.round(u.hp), maxHp:u.maxHp,
  shield:Math.round(u.shield || 0), maxShield:u.maxShield || 0,
  role:u.role, owner:u.owner, name:u.name, glyph:u.glyph, color:u.color,
  boss:!!u.boss, kind:u.kind, facing:u.facing || 0,
  hitFlash:u.hitFlash || 0, dead:!!u.dead, deathTimer:u.deathTimer || 0,
  buffs:(u.buffs || []).filter(b => b.time > 0).map(b => b.type)
}));

const compactFx = effects => (effects || []).map(e => ({
  type:e.type, x:e.x, y:e.y, r:e.r, text:e.text,
  color:e.color, time:e.time, vy:e.vy
}));

const compactProjectiles = ps => (ps || []).map(p => ({
  x:p.x, y:p.y, color:p.color,
  trail:(p.trail || []).map(t => [t[0], t[1]])
}));

const ssOf = ss => ({ hp:Math.round(ss.hp), maxHp:ss.maxHp, hitFlash:ss.hitFlash || 0 });

function frameOf(game){
  const lanes = game.lanes || {};
  const player = lanes.player || { units:[], projectiles:[], effects:[], ss:{hp:0,maxHp:1} };
  const enemy  = lanes.enemy  || { units:[], projectiles:[], effects:[], ss:{hp:0,maxHp:1} };
  return {
    t:Math.round(game.time * 100) / 100,
    wave:game.wave || 1,
    phase:game.currentPhase || game.phase || 'BuildPhase',
    workers:game.workers || 0,
    ss:{ player:ssOf(player.ss), enemy:ssOf(enemy.ss) },
    towers:(game.board?.towers || []).map(t => ({
      uid:t.uid, col:t.col, row:t.row, x:t.x, y:t.y,
      name:t.def?.name || t.name, glyph:t.glyph, color:t.color,
      upgraded:!!t.upgraded
    })),
    lanes:{
      player:{ units:compactUnits(player.units), projectiles:compactProjectiles(player.projectiles), effects:compactFx(player.effects) },
      enemy:{ units:compactUnits(enemy.units), projectiles:compactProjectiles(enemy.projectiles), effects:compactFx(enemy.effects) }
    }
  };
}

export class ReplayRecorder {
  constructor(game, interval = 0.3){
    this.interval = interval;
    this.acc = interval;
    this.frames = [];
    this.meta = {
      version:1,
      builder:game.builder?.name || game.builderId || 'Unknown',
      difficulty:game.difficulty?.id || 'normal',
      waves:game.opts?.waves || 1,
      mutators:(game.mutators || []).slice(),
      startedAt:Date.now()
    };
    this.capture(game);
  }

  sample(game, dt){
    this.acc += dt;
    if(this.acc < this.interval) return false;
    this.acc = 0;
    this.capture(game);
    return true;
  }

  capture(game){
    if(this.frames.length >= MAX_FRAMES) this.frames.shift();
    this.frames.push(frameOf(game));
  }

  toJSON(){ return { ...this.meta, interval:this.interval, frames:this.frames }; }
}

export class Replay {
  constructor(data){
    this.meta = data?.meta || {
      version:1, builder:'Unknown', difficulty:'normal', waves:1,
      mutators:[], startedAt:Date.now()
    };
    this.interval = data?.interval || 0.3;
    this.frames = (data?.frames || []).slice();
    this.cursor = 0;
    this.playing = true;
    this.speed = 1;
    this.duration = this.frames.length ? this.frames[this.frames.length - 1].t : 0;
  }

  static fromJSON(data){
    // Accept both the recorder's flat export and the {meta, frames} wrapper.
    if(data && !data.meta && Array.isArray(data.frames)){
      return new Replay({
        meta:{
          version:data.version||1, builder:data.builder||'Unknown',
          difficulty:data.difficulty||'normal', waves:data.waves||1,
          mutators:data.mutators||[], startedAt:data.startedAt||Date.now()
        },
        interval:data.interval||0.3,
        frames:data.frames
      });
    }
    return new Replay(data);
  }

  toJSON(){ return { meta:this.meta, interval:this.interval, frames:this.frames }; }

  /* Nearest frame at or before t (binary search). */
  frameAt(t){
    const frames = this.frames;
    if(!frames.length) return null;
    let lo = 0, hi = frames.length - 1;
    while(lo < hi){
      const mid = (lo + hi + 1) >> 1;
      if(frames[mid].t <= t) lo = mid; else hi = mid - 1;
    }
    return frames[lo];
  }

  /* Wave start times, for timeline markers. */
  markers(){
    const out = [];
    let last = null;
    for(const f of this.frames){
      if(f.wave !== last){ out.push({ t:f.t, wave:f.wave }); last = f.wave; }
    }
    return out;
  }

  /* A Game-shaped, read-only view consumable by render() and renderEnemy(). */
  view(t){
    const f = this.frameAt(t) || {
      t:0, wave:1, phase:'BuildPhase', workers:0,
      ss:{player:{hp:1,maxHp:1},enemy:{hp:1,maxHp:1}},
      towers:[], lanes:{player:{units:[],projectiles:[],effects:[]},enemy:{units:[],projectiles:[],effects:[]}}
    };
    const grid = Array.from({length:14},()=>Array.from({length:8},()=>({tower:null})));
    for(const tower of f.towers){
      if(grid[tower.row] && grid[tower.row][tower.col]) grid[tower.row][tower.col].tower = tower;
    }
    const lane = (data, side) => ({
      side,
      units:data.units.map(u => ({ ...u, maxHp:u.maxHp || 1 })),
      projectiles:data.projectiles,
      effects:data.effects,
      ss:{ x:side==='player'?70:930, y:300, ...f.ss[side], fraction:f.ss[side].maxHp?f.ss[side].hp/f.ss[side].maxHp:0 }
    });
    return {
      time:f.t, wave:f.wave, currentPhase:f.phase, phase:f.phase,
      workers:f.workers, hoverTile:null,
      board:{ towers:f.towers, cell:(c,r)=>grid[r]?.[c] || {tower:null} },
      lanes:{ player:lane(f.lanes.player,'player'), enemy:lane(f.lanes.enemy,'enemy') }
    };
  }
}

export function downloadReplay(replay, filename){
  const data = JSON.stringify(replay instanceof Replay ? replay.toJSON() : replay);
  const blob = new Blob([data], { type:'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename || `squadron-replay-${Date.now()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
