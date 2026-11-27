/* ============================================================
   Ladder & match archive - pure, dependency-free server state.

   No HTTP, no persistence layer: the host owns instances of these classes
   and serialises them to JSON endpoints. Keeping them pure makes the rating
   logic testable in isolation.
   ============================================================ */

const DEFAULT_RATING = 1000;
const K_FACTOR = 32;

const num = (v, fallback=0) => Number.isFinite(v) ? v : fallback;

export class Ladder {
  constructor(entries = {}){
    this.entries = new Map();
    for(const [id, data] of Object.entries(entries || {})) this.entries.set(id, { ...data, id });
    this.processed = new Set();
  }

  static expected(ratingA, ratingB){
    return 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
  }

  player(id, name){
    if(!this.entries.has(id)){
      this.entries.set(id, {
        id, name:String(name || id).slice(0,20), rating:DEFAULT_RATING,
        games:0, wins:0, losses:0, streak:0, lastPlayed:null
      });
    }
    const p = this.entries.get(id);
    if(name && p.name !== String(name).slice(0,20)) p.name = String(name).slice(0,20);
    return p;
  }

  get(id){ return this.entries.get(id) || null; }

  /* Record one finished match. Returns null when the id was already processed. */
  record(match){
    if(!match || !match.id) return null;
    if(this.processed.has(match.id)) return null;
    const winner = match.winner==='A'||match.winner==='B' ? match.winner : null;
    if(!winner) return null;
    const teams = match.teams || {};
    const side = side => (teams[side] || []).filter(p => p && p.id && !p.bot);
    const a = side('A'), b = side('B');
    if(!a.length || !b.length) return null;

    const players = a.concat(b).map(p => this.player(p.id, p.name));
    const avg = list => list.reduce((sum,p) => sum + this.player(p.id,p.name).rating, 0) / list.length;
    const expectedA = Ladder.expected(avg(a), avg(b));
    const scoreA = winner==='A' ? 1 : 0;
    const delta = Math.round(K_FACTOR * (scoreA - expectedA));

    const apply = (list, change) => {
      const share = Math.round(change / list.length);
      for(const p of list){
        const e = this.player(p.id, p.name);
        e.rating = Math.max(100, e.rating + share);
        e.games++;
        const won = (change > 0);
        if(won){ e.wins++; e.streak = Math.max(1, e.streak + 1); }
        else { e.losses++; e.streak = Math.min(-1, e.streak - 1); }
        e.lastPlayed = match.at || Date.now();
      }
    };
    apply(a, delta);
    apply(b, -delta);

    this.processed.add(match.id);
    if(this.processed.size > 2000){
      const keep = Array.from(this.processed).slice(-1000);
      this.processed = new Set(keep);
    }
    return { id:match.id, winner, delta, players:players.map(p => ({ id:p.id, rating:p.rating })) };
  }

  top(limit = 20){
    return Array.from(this.entries.values())
      .sort((x,y) => y.rating - x.rating || y.wins - x.wins)
      .slice(0, Math.max(0, Math.min(100, limit)));
  }

  toJSON(){ return Object.fromEntries(this.entries); }
}

export class MatchArchive {
  constructor(limit = 50){
    this.limit = Math.max(1, limit);
    this.matches = [];
    this.byId = new Map();
    this.seq = 0;
  }

  add(record){
    const id = record?.id || `m${++this.seq}`;
    const item = { ...record, id, at:num(record?.at, Date.now()) };
    this.matches.unshift(item);
    this.byId.set(id, item);
    while(this.matches.length > this.limit){
      const old = this.matches.pop();
      if(old) this.byId.delete(old.id);
    }
    return item;
  }

  get(id){ return this.byId.get(id) || null; }

  /* Metadata only - never ship full snapshots in list responses. */
  recent(limit = 20){
    return this.matches.slice(0, Math.max(0, Math.min(50, limit))).map(m => ({
      id:m.id, room:m.room, at:m.at, winner:m.winner, wave:m.wave,
      duration:m.duration, players:(m.players || []).map(p => ({
        id:p.id, name:p.name, team:p.team, rating:num(p.rating, DEFAULT_RATING)
      }))
    }));
  }

  toJSON(){ return this.matches; }
}
