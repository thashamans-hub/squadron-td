/* ============================================================
   Career profile & achievements - persistent progression.

   Versioned localStorage schema with a safe in-memory fallback so the
   game also works when storage is unavailable (private mode, file://).
   ============================================================ */

const KEY = 'sqtd-career-v1';
const VERSION = 1;

const blank = () => ({
  version: VERSION,
  games: 0, wins: 0, losses: 0,
  kills: 0, leaks: 0, damage: 0,
  bestWave: 0, totalWaves: 0,
  builderWins: {},
  builderGames: {},
  achievements: [],
  recent: [],
  lastPlayed: null
});

const achievement = (id, name, desc, glyph, test) => ({ id, name, desc, glyph, test });

export const ACHIEVEMENTS = [
  achievement('first-blood', 'FIRST BLOOD', 'Win your first match.', '✦',
    (p, m) => m.win),
  achievement('survivor', 'SURVIVOR', 'Reach wave 10 in any match.', '◈',
    (p, m) => m.wave >= 10),
  achievement('untouchable', 'UNTOUCHABLE', 'Win without a single leak.', '◇',
    (p, m) => m.win && m.leaks === 0),
  achievement('boss-slayer', 'BOSS SLAYER', 'Reach wave 20.', '☠',
    (p, m) => m.wave >= 20),
  achievement('veteran', 'VETERAN', 'Play 10 matches.', '★',
    p => p.games >= 10),
  achievement('centurion', 'CENTURION', 'Accumulate 1,000 kills.', '⚔',
    p => p.kills >= 1000),
  achievement('collector', 'COLLECTOR', 'Win with 3 mutators active.', '❖',
    (p, m) => m.win && (m.mutators || []).length >= 3),
  achievement('tycoon', 'TYCOON', 'Win with 100+ income.', '$',
    (p, m) => m.win && m.income >= 100),
  achievement('team-player', 'TEAM PLAYER', 'Win an online multiplayer match.', '⚑',
    (p, m) => m.win && !!m.mp),
  achievement('perfectionist', 'PERFECTIONIST', 'Clear all 31 waves.', '♛',
    (p, m) => m.wave >= 31),
  achievement('brutal-force', 'BRUTAL FORCE', 'Win on Brutal difficulty.', '⚡',
    (p, m) => m.win && m.difficulty === 'brutal'),
  achievement('specialist', 'SPECIALIST', 'Win 3 times with one builder.', '✧',
    (p, m) => m.win && (p.builderWins[m.builder] || 0) >= 3)
];

export class ProfileManager {
  constructor(storage){
    this.storage = storage !== undefined ? storage : (() => {
      try { return globalThis.localStorage || null; } catch { return null; }
    })();
    this.cache = null;
    this.memory = null;
  }

  /* ---------------- persistence ---------------- */
  read(){
    if(!this.storage) return this.memory || blank();
    try{
      const raw = this.storage.getItem(KEY);
      if(!raw) return blank();
      const data = JSON.parse(raw);
      if(!data || data.version !== VERSION) return blank();
      return Object.assign(blank(), data);
    }catch{ return blank(); }
  }

  get data(){
    if(!this.cache) this.cache = this.read();
    return this.cache;
  }

  save(){
    const data = this.data;
    this.memory = data;
    if(!this.storage) return false;
    try { this.storage.setItem(KEY, JSON.stringify(data)); return true; }
    catch { return false; }
  }

  reset(){
    this.cache = blank();
    this.memory = this.cache;
    if(this.storage){ try { this.storage.removeItem(KEY); } catch {} }
    return this.cache;
  }

  /* ---------------- match recording ---------------- */
  recordMatch(result){
    const m = Object.assign({
      win:false, wave:0, kills:0, leaks:0, damage:0, income:0,
      builder:'ghost', difficulty:'normal', mutators:[], mp:false,
      at:Date.now()
    }, result || {});
    const p = this.data;

    p.games++;
    p.builderGames[m.builder] = (p.builderGames[m.builder] || 0) + 1;
    if(m.win){ p.wins++; p.builderWins[m.builder] = (p.builderWins[m.builder] || 0) + 1; }
    else p.losses++;
    p.kills += Math.max(0, Math.floor(m.kills || 0));
    p.leaks += Math.max(0, Math.floor(m.leaks || 0));
    p.damage += Math.max(0, Math.floor(m.damage || 0));
    p.totalWaves += Math.max(0, Math.floor(m.wave || 0));
    p.bestWave = Math.max(p.bestWave, Math.floor(m.wave || 0));
    p.lastPlayed = m.at;

    p.recent.unshift({
      win:m.win, wave:m.wave, kills:m.kills, builder:m.builder,
      difficulty:m.difficulty, mp:m.mp, at:m.at
    });
    if(p.recent.length > 10) p.recent.length = 10;

    const newly = [];
    for(const a of ACHIEVEMENTS){
      if(p.achievements.includes(a.id)) continue;
      let unlocked = false;
      try { unlocked = !!a.test(p, m); } catch { unlocked = false; }
      if(unlocked){ p.achievements.push(a.id); newly.push(a); }
    }
    this.save();
    return { newly, data:p };
  }

  has(id){ return this.data.achievements.includes(id); }

  get winRate(){
    return this.data.games ? Math.round(this.data.wins / this.data.games * 100) : 0;
  }

  get summary(){
    const p = this.data;
    return {
      games:p.games, wins:p.wins, losses:p.losses, winRate:this.winRate,
      kills:p.kills, leaks:p.leaks, damage:p.damage,
      bestWave:p.bestWave, totalWaves:p.totalWaves,
      achievements:p.achievements.length, totalAchievements:ACHIEVEMENTS.length
    };
  }

  get builderStats(){
    const p = this.data;
    const ids = new Set([...Object.keys(p.builderGames||{}), ...Object.keys(p.builderWins||{})]);
    return Array.from(ids).map(id => {
      const games = num(p.builderGames?.[id]);
      const wins = num(p.builderWins?.[id]);
      return { id, games, wins, winRate:games ? Math.round(wins/games*100) : 0 };
    }).sort((a,b) => b.wins - a.wins || b.games - a.games);
  }

  get medalProgress(){
    const p = this.data;
    const remaining = ACHIEVEMENTS.filter(a => !p.achievements.includes(a.id));
    return {
      unlocked:p.achievements.length, total:ACHIEVEMENTS.length,
      percent:Math.round(p.achievements.length / ACHIEVEMENTS.length * 100),
      remaining:remaining.map(a => ({ id:a.id, name:a.name, desc:a.desc, glyph:a.glyph }))
    };
  }

  /* ---------------- portability ---------------- */
  exportJSON(){
    return JSON.stringify({ app:'squadron-td-career', ...this.data }, null, 2);
  }

  importJSON(raw){
    const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if(!data || typeof data !== 'object') throw new Error('Invalid career file.');
    if(data.app && data.app !== 'squadron-td-career') throw new Error('Not a Squadron TD career file.');
    if(num(data.version) !== VERSION) throw new Error('Unsupported career file version.');
    const base = blank();
    for(const key of Object.keys(base)){
      if(key === 'version') continue;
      if(data[key] === undefined) continue;
      if(base[key] === null){
        if(data[key] !== null && !Number.isFinite(data[key]) && typeof data[key] !== 'string')
          throw new Error(`Invalid field: ${key}`);
      } else {
        const expected = Array.isArray(base[key]) ? 'array'
          : typeof base[key] === 'object' ? 'object' : typeof base[key];
        const actual = Array.isArray(data[key]) ? 'array'
          : data[key] !== null && typeof data[key] === 'object' ? 'object' : typeof data[key];
        if(actual !== expected) throw new Error(`Invalid field: ${key}`);
      }
      base[key] = data[key];
    }
    base.achievements = base.achievements.filter(id => ACHIEVEMENTS.some(a => a.id === id));
    base.recent = base.recent.slice(0, 10);
    this.cache = base;
    this.save();
    return base;
  }
}

function num(v, fallback = 0){ return Number.isFinite(v) ? v : fallback; }

export const Profile = new ProfileManager();
