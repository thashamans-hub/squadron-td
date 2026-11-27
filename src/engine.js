/* ============================================================
   Squadron Tower Defense - simulation engine

   Architecture follows the supplied design:
     MatchStateMachine  Lobby -> BuildPhase -> CombatPhase -> RoundEndPhase
     PlayerBoard        GridCell[8,14], minerals, gas, income, incoming sends
     SecuritySystem     shared team HP pool
     TowerBlueprint     pure data (src/data.js)
     UnitEntity         building <-> AI agent, homePosition, reset on round end
     CombatAI           re-acquires target every 0.2s, waypoint fallback
     DamageCalculator   base * attackType x armorType multiplier
     LaneAssistSystem   teleports survivors to the assist zone after a clear
     EconomyManager     fixed 1s gas tick
     CommandManager     validates every Cmd* intent before mutating state
   ============================================================ */
import { BUILDERS, WAVES, SENDS, ECON, DAMAGE_TYPES, damageMultiplier, getBuilder,
         MUTATORS, TARGETING_MODES, DIFFICULTIES, getWave, gasCapFor, orbCost, SS_ORBS } from './data.js';
import { getCellCenter, screenToGrid, ISO_CONFIG, GRID_MASK } from './iso.js';

const rnd = (a,b)=>a+Math.random()*(b-a);
const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
const dist = (a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let UID = 1;

export const Phase = {
  LOBBY:'Lobby', BUILD:'BuildPhase', COMBAT:'CombatPhase',
  ROUND_END:'RoundEndPhase', GAMEOVER:'GameOver'
};

export const GRID = { cols:8, rows:10 };

/* ---------------- static damage helper ---------------- */
export class DamageCalculator {
  static calculate(base, attackType, armorType, modifiers=1){
    const mult=damageMultiplier(attackType,armorType);
    if(mult===0) return 0; // Spell vs Psionic
    return Math.max(0.2, base * mult * modifiers);
  }
}

/* ---------------- grid ---------------- */
export class GridCell {
  constructor(col,row){ this.col=col; this.row=row; this.tower=null; }
}

/* ---------------- shared Security System ---------------- */
export class SecuritySystem {
  constructor(side){
    this.side=side;
    this.x=side==='player'?70:930; this.y=300;
    this.maxHp=ECON.ssBaseHp; this.hp=this.maxHp;
    this.shield=0; this.maxShield=0;
    this.armor='Massive'; this.glyph='◈'; this.hitFlash=0;
    this.damageBonus=0; this.regen=0; this.maxEnergy=0; this.energy=0;
    this.cd=0; this.owner='player';
  }
  takeDamage(amount,attackType='Normal'){
    let dmg=DamageCalculator.calculate(amount,attackType,this.armor);
    if(this.shield>0){ const a=Math.min(this.shield,dmg); this.shield-=a; dmg-=a; }
    this.hp=Math.max(0,this.hp-dmg); this.hitFlash=1;
    return dmg;
  }
  get fraction(){ return this.maxHp?this.hp/this.maxHp:0; }
}

/* ---------------- player board ---------------- */
export class PlayerBoard {
  constructor(side){
    this.side=side;
    this.grid=[];
    for(let r=0;r<GRID.rows;r++){
      const row=[]; for(let c=0;c<GRID.cols;c++) row.push(new GridCell(c,r));
      this.grid.push(row);
    }
    this.minerals=ECON.startMinerals;
    this.gas=ECON.startGas;
    this.income=ECON.startIncome;
    this.workers=0;
    this.workerCost=ECON.workerBaseCost;
    this.gasLevel=0; this.speedLevel=0; this.ssLevel=0;
    this.supplyUsed=0; this.supplyMax=ECON.startSupply;
    this.towers=[];
    this.incomingSends=[];
    this.incomingCreeps=[];
  }
  cell(col,row){ return this.grid[row]&&this.grid[row][col]; }
  get supplyLeft(){ return this.supplyMax-this.supplyUsed; }
}

/* ---------------- state machine ---------------- */
export class MatchStateMachine {
  constructor(game){ this.game=game; this.phase=Phase.LOBBY; this.timeInPhase=0; }
  get valid(){
    return {
      [Phase.LOBBY]:[Phase.BUILD],
      [Phase.BUILD]:[Phase.COMBAT,Phase.GAMEOVER],
      [Phase.COMBAT]:[Phase.ROUND_END,Phase.GAMEOVER],
      [Phase.ROUND_END]:[Phase.BUILD,Phase.GAMEOVER],
      [Phase.GAMEOVER]:[]
    }[this.phase]||[];
  }
  transition(to){
    if(to===this.phase) return false;
    if(!this.valid.includes(to)) return false;
    this.phase=to; this.timeInPhase=0;
    this.game.emit('phase',{phase:to});
    return true;
  }
  update(dt){
    this.timeInPhase+=dt;
    if(this.phase===Phase.BUILD && this.game.timer<=0) this.transition(Phase.COMBAT);
    if(this.phase===Phase.ROUND_END && this.timeInPhase>=this.game.roundEndTime){
      this.game.beginNextRound();
    }
  }
}

/* ---------------- fixed-tick economy ---------------- */
export class EconomyManager {
  static gasRate(board,bonus=1){
    const slow=board.workerSlow>0?0.5:1;
    return board.workers*ECON.gasPerWorker*
      (1+board.gasLevel*ECON.gasUpgradeBonus)*
      (1+board.speedLevel*ECON.speedPerLevel)*slow*bonus;
  }
  static tick(game,dt){
    const b=game.board;
    game.gasTickAcc+=dt;
    while(game.gasTickAcc>=1){
      game.gasTickAcc-=1;
      const gasBonus=(game.hasMutator('bonanza')||game.hasMutator('veteran'))?1.5:1;
      b.gas+=EconomyManager.gasRate(b,gasBonus);
      game.aiGas+=12+game.wave*2;
    }
    if(b.workerSlow>0) b.workerSlow=Math.max(0,b.workerSlow-dt);
  }
}

/* ---------------- lane assist ---------------- */
export class LaneAssistSystem {
  static update(game,lane){
    if(game.combatClock<1.5) return;
    const pending=game.spawnQueue.some(s=>
      s.kind==='creep'||s.kind==='enemycreep'||s.kind==='send'||s.kind==='aiSend');
    if(pending) return;
    const attackers=lane.units.some(u=>u.alive()&&u.role==='attacker');
    if(attackers) { lane.assistActive=false; return; }
    if(lane.units.length && !lane.assistActive){
      lane.assistActive=true;
      game.emit('assist',{side:lane.side});
    }
    if(lane.assistActive){
      const goalX=lane.side==='player'?120:880;
      for(const u of lane.units){
        if(!u.alive()||u.role!=='defender'||u.summoned) continue;
        const d=Math.hypot(u.x-goalX,u.y-300);
        if(d>40){ u.x+=(goalX-u.x)*0.06; u.y+=(300-u.y)*0.06; }
      }
    }
  }
}

/* ---------------- unit entity ---------------- */
export class UnitEntity {
  constructor(o){
    Object.assign(this,{
      uid:UID++, x:0, y:300, homePosition:{x:0,y:300}, role:'defender', owner:'player',
      kind:'fighter', name:'Unit', glyph:'●', color:'#fff', maxHp:100, hp:100,
      shield:0, maxShield:0, dmg:[5,10], as:1, range:1, dmgType:'Normal', armor:'Light',
      speed:1.4, energy:0, maxEnergy:0, bounty:0, income:0, cd:0, castCd:0, auraCd:0,
      attackCd:0, scanTimer:Math.random()*0.2, target:null, buffs:[], effects:[],
      dead:false, deathTimer:0, summonOnKill:0, ability:null, splash:0, lifesteal:0,
      evade:0, reflect:0, dr:0, multi:0, blast:0, blastCost:0, blastPending:0,
      asBurst:0, asBurstAbility:null, stunChance:0, slowOnHit:0, drAbility:0,
      lastAttacker:null, facing:0, animation:Math.random()*6, hitFlash:0,
      summoned:false, boss:false, towerRef:null, shape:'ranged'
    },o);
    this.maxHp=this.hp;
    if(!o||o.homePosition===undefined) this.homePosition={x:this.x,y:this.y};
  }
  buff(type){ let v=0; for(const b of this.buffs) if(b.time>0&&b.type===type) v+=b.val; return v; }
  addBuff(type,val,time){ this.buffs.push({type,val,time:Math.max(time,0.1)}); }
  clearBuffs(){ this.buffs=this.buffs.filter(b=>b.time>0); }
  alive(){ return !this.dead && this.hp>0; }
  isHostile(o){ return this.role!==o.role; }
  resetToHome(){
    this.x=this.homePosition.x; this.y=this.homePosition.y;
    this.hp=this.maxHp; this.shield=0; this.dead=false; this.deathTimer=0;
    this.buffs=[]; this.effects=[]; this.cd=0; this.castCd=0;
  }
}

/* ---------------- lane ---------------- */
export class Lane {
  constructor(side){
    this.side=side;
    this.units=[]; this.projectiles=[]; this.effects=[];
    this.ss=new SecuritySystem(side);
    this.leaks=0; this.assistActive=false;
  }
}

/* ---------------- command validation layer ---------------- */
export class CommandManager {
  constructor(game){ this.game=game; }
  CmdPlaceTower(col,row,tier){
    const g=this.game,b=g.board;
    if(g.currentPhase!==Phase.BUILD) return g.fail('Towers can only be placed in the build phase.');
    if(col<0||col>=GRID.cols||row<0||row>=GRID.rows) return false;
    if(!b.cell(col,row)||GRID_MASK[row]?.[col]!==1) return g.fail('That cell is not buildable.');
    if(b.cell(col,row).tower) return g.fail('That grid cell is occupied.');
    if(tier<0||tier>5) return g.fail('Unknown tower blueprint.');
    const bp=g.builder.towers[tier];
    if(b.minerals<bp.cost) return g.fail('Not enough minerals.');
    if(b.supplyLeft<bp.supply) return g.fail('Not enough supply.');
    b.minerals-=bp.cost; b.supplyUsed+=bp.supply;
    const t=g.makeTower(bp,col,row);
    b.cell(col,row).tower=t;
    b.towers.push(t);
    g.emit('build',{tower:t});
    return t;
  }
  CmdUpgradeTower(t){
    const g=this.game,b=g.board;
    if(g.currentPhase!==Phase.BUILD) return g.fail('Upgrade during the build phase.');
    if(!t) return g.fail('No tower selected.');
    const level=t.level||0;
    if(level>=2||!t.def.up2Name) return g.fail('Already fully upgraded.');
    const second=level===1;
    const cost=second?t.def.up2Cost:t.def.upCost;
    if(b.minerals<cost) return g.fail('Not enough minerals to upgrade.');
    b.minerals-=cost;
    const oldSupply=t.supply;
    if(second){
      t.level=2; t.maxHp=t.def.up2Hp; t.dmg=t.def.up2Dmg.slice();
      if(t.def.up2DmgType) t.dmgType=t.def.up2DmgType;
      if(t.def.up2Armor) t.armor=t.def.up2Armor;
      t.energy=t.def.up2Energy??t.energy; t.maxEnergy=t.energy||0;
      t.ability=t.def.up2Ability||t.ability;
      if(t.def.up2Range) t.range=t.def.up2Range;
      t.supply=t.def.up2Supply??t.supply;
    } else {
      t.level=1; t.upgraded=true; t.maxHp=t.def.upHp; t.dmg=t.def.upDmg.slice();
      t.energy=t.def.upEnergy??t.energy; t.maxEnergy=t.energy||0;
      t.ability=t.def.upgradeAbility||t.ability;
      if(t.def.upRange) t.range=t.def.upRange;
      t.supply=t.def.upSupply??t.supply;
    }
    t.hp=t.maxHp;
    b.supplyUsed+=t.supply-oldSupply;
    g.emit('upgrade',{tower:t,level:t.level});
    return true;
  }
  CmdSellTower(t){
    const g=this.game,b=g.board;
    if(g.currentPhase!==Phase.BUILD) return g.fail('Sell during the build phase.');
    const i=b.towers.indexOf(t); if(i<0) return false;
    let spent=t.def.cost;
    if(t.level>=1) spent+=t.def.upCost;
    if(t.level>=2) spent+=t.def.up2Cost;
    const refund=Math.round(spent*ECON.sellRefund);
    b.minerals+=refund; b.supplyUsed-=t.supply; b.towers.splice(i,1);
    if(b.cell(t.col,t.row)) b.cell(t.col,t.row).tower=null;
    g.emit('sell',{tower:t,refund});
    return refund;
  }
  CmdBuyWorker(){
    const g=this.game,b=g.board;
    if(g.currentPhase!==Phase.BUILD) return g.fail('Workers are built during the build phase.');
    if(b.minerals<b.workerCost) return g.fail('Not enough minerals.');
    b.minerals-=b.workerCost; b.workers++; b.workerCost+=ECON.workerCostStep;
    g.emit('worker',{}); return true;
  }
  CmdUpgradeGas(){
    const g=this.game,b=g.board,c=ECON.gasUpgradeCost+b.gasLevel*ECON.gasUpgradeStep;
    if(b.minerals<c) return g.fail('Not enough minerals.');
    b.minerals-=c; b.gasLevel++; return true;
  }
  CmdUpgradeSpeed(){
    const g=this.game,b=g.board,c=ECON.speedUpgradeCost+b.speedLevel*ECON.speedUpgradeStep;
    if(b.minerals<c) return g.fail('Not enough minerals.');
    b.minerals-=c; b.speedLevel++; return true;
  }
  CmdUpgradeSupply(){
    const g=this.game,b=g.board;
    if(b.supplyMax>=ECON.maxSupply) return g.fail('Supply is maxed.');
    const c=ECON.supplyUpgradeCost+(b.supplyMax-ECON.startSupply)/ECON.supplyPerUpgrade*ECON.supplyUpgradeStep;
    if(b.minerals<c) return g.fail('Not enough minerals.');
    b.minerals-=c; b.supplyMax=Math.min(ECON.maxSupply,b.supplyMax+ECON.supplyPerUpgrade);
    return true;
  }
  CmdUpgradeSS(){
    const g=this.game,b=g.board,c=ECON.ssUpgradeCost+b.ssLevel*ECON.ssUpgradeStep;
    if(b.gas<c) return g.fail('Not enough gas.');
    b.gas-=c; b.ssLevel++;
    const ss=g.lanes.player.ss;
    ss.maxHp+=ECON.ssUpgradeHp; ss.hp+=ECON.ssUpgradeHp; b.income+=4;
    return true;
  }
  CmdBuyOrb(color){
    const g=this.game,b=g.board;
    if(!SS_ORBS[color]) return g.fail('Unknown orb.');
    const owned=g.ssOrbs[color]||0;
    const cost=orbCost(color,owned);
    if(b.gas<cost) return g.fail('Not enough gas.');
    b.gas-=cost; g.ssOrbs[color]=owned+1; b.income+=4;
    const ss=g.lanes.player.ss;
    if(color==='red') ss.damageBonus+=12;
    if(color==='blue'){ ss.maxShield+=350; ss.shield+=350; ss.maxEnergy+=100; ss.energy+=100; }
    if(color==='green'){ ss.maxHp+=1000; ss.hp+=1000; ss.regen+=2; }
    g.emit('orb',{color,cost});
    return true;
  }
  CmdBuySend(i){
    const g=this.game,b=g.board,s=SENDS[i];
    if(!s) return g.fail('Unknown send.');
    const cost=g.hasMutator('capitalism')?Math.ceil(s.gas*0.8):s.gas;
    if(b.gas<cost) return g.fail('Not enough gas.');
    b.gas-=cost; b.income+=s.income;
    b.incomingSends.push(i);
    g.stats.totals.sends++;
    g.emit('send',{index:i}); return true;
  }
  CmdStartWave(){
    if(this.game.currentPhase!==Phase.BUILD) return false;
    this.game.startWave(); return true;
  }
}

/* ============================================================
   Game
   ============================================================ */
export class Game {
  constructor(opts={}){
    this.opts=Object.assign({
      builder:'ghost', waves:1, builderMode:'select', ai:true,
      mutators:[], difficulty:'normal', practice:false,
      flag:'none', race:'Random'
    },opts);
    this.builderId=this.opts.builder;
    this.builder=getBuilder(this.builderId);
    this.mutators=this.opts.mutators.filter(id=>MUTATORS.some(m=>m.id===id));
    if(this.opts.builderMode==='classic'||this.opts.builderMode==='classicRefined') this.mutators=[];
    this.difficulty=DIFFICULTIES.find(d=>d.id===this.opts.difficulty)||DIFFICULTIES[1];
    this.targeting='closest';
    if(this.opts.builderMode==='chaos'||this.builderId==='chaos') this.rerollChaosTowers();
    if(this.opts.builderMode==='chaosRefined') this.rollSharedBuilder();
    this.boards={ player:new PlayerBoard('player'), enemy:new PlayerBoard('enemy') };
    this.board=this.boards.player;
    // Three Ex mode: triple creeps, double starting minerals, +5 supply.
    if(this.opts.waves===3){ this.board.minerals=600; this.board.supplyMax=15; }
    this.ssOrbs={red:0,blue:0,green:0};
    this.lanes={ player:new Lane('player'), enemy:new Lane('enemy') };
    this.machine=new MatchStateMachine(this);
    this.commands=new CommandManager(this);
    this.paused=false; this.over=false;
    this.wave=1; this.timer=ECON.buildTime; this.roundEndTime=2.2;
    this.time=0; this.gasTickAcc=0; this.speed=1;
    this.aiGas=40; this.enemyIncome=0;
    this.kills=0; this.leaks=0; this.damageDealt=0;
    this.spawnQueue=[]; this.combatClock=0;
    this.selectedTier=-1; this.hoverTile=null;
    this.events=[]; this.log=[];
    this.stats={ perWave:[], totals:{ kills:0,leaks:0,damage:0,sends:0,gasEarned:0,mineralsEarned:0 } };
    this.waveKills=0; this.waveLeaks=0; this.waveDamage=0;
    if(this.hasMutator('overdrive')) this.timer-=5;
    this.machine.transition(Phase.BUILD);
  }

  hasMutator(id){ return this.mutators.includes(id); }

  /* Chaos Refined: one random builder shared by all players each wave */
  rollSharedBuilder(){
    const pool=BUILDERS.filter(b=>b.id!=='chaos'&&b.id!=='custom');
    this.builder=pool[Math.floor(Math.random()*pool.length)];
    this.builderId=this.builder.id;
    this.sharedBuilderWave=this.wave;
  }

  rerollChaosTowers(){
    const pool=BUILDERS.filter(b=>b.id!=='chaos'&&b.id!=='custom');
    const towers=[];
    for(let i=0;i<6;i++){
      const b=pool[Math.floor(Math.random()*pool.length)];
      const t=b.towers[Math.floor(Math.random()*b.towers.length)];
      const costs=[25,65,110,165,230,320], supplies=[1,1,2,2,3,3];
      towers.push({...t,tier:i+1,cost:costs[i],upCost:Math.round(costs[i]*1.55),supply:supplies[i]});
    }
    this.builder={...getBuilder('chaos'),towers,glyph:'🌀',name:'CHAOS'};
  }

  /* resource aliases keep simulation code concise */
  get minerals(){return this.board.minerals} set minerals(v){this.board.minerals=v}
  get gas(){return this.board.gas} set gas(v){this.board.gas=v}
  get income(){return this.board.income} set income(v){this.board.income=v}
  get workers(){return this.board.workers} set workers(v){this.board.workers=v}
  get supplyUsed(){return this.board.supplyUsed} set supplyUsed(v){this.board.supplyUsed=v}
  get supplyMax(){return this.board.supplyMax} set supplyMax(v){this.board.supplyMax=v}
  get workerCost(){return this.board.workerCost} set workerCost(v){this.board.workerCost=v}
  get towers(){return this.board.towers}
  get workerSlow(){return this.board.workerSlow||0} set workerSlow(v){this.board.workerSlow=v}
  get currentPhase(){return this.machine.phase}

  emit(type,data){
    const e={type,data,t:Math.round(this.time*100)/100};
    this.events.push(e);
    if(this.log.length<2000) this.log.push(e);
  }
  fail(msg){ this.emit('error',{msg}); return false; }

  selectTier(i){ this.selectedTier=(this.selectedTier===i?-1:i); }

  makeTower(bp,col,row,upgraded=false){
    const {x:cx,y:cy}=getCellCenter(col,row);
    return {
      uid:UID++,def:bp,tier:bp.tier,upgraded,level:upgraded?1:0,col,row,x:cx,y:cy,
      supply:bp.supply,
      hp:upgraded?bp.upHp:bp.hp,maxHp:upgraded?bp.upHp:bp.hp,
      shield:0,maxShield:0,energy:upgraded?(bp.upEnergy??bp.energy):bp.energy,
      maxEnergy:(upgraded?bp.upEnergy:bp.energy)||0,active:false,
      castCd:0,auraCd:0,hitFlash:0,
      ability:(upgraded&&bp.upgradeAbility)?bp.upgradeAbility:bp.ability,
      dmg:(upgraded?bp.upDmg:bp.dmg).slice(),
      range:bp.upRange??bp.range, dmgType:bp.dmgType,armor:bp.armor,
      color:bp.color,glyph:bp.glyph
    };
  }

  /* ---------------- round flow ---------------- */
  startWave(){
    if(this.currentPhase!==Phase.BUILD) return;
    this.machine.transition(Phase.COMBAT);
    this.combatClock=0; this.spawnQueue=[];
    this.waveKills=0; this.waveLeaks=0; this.waveDamage=0;
    if(this.opts.builderMode==='chaos'||this.builderId==='chaos') this.rerollChaosTowers();
    if(this.opts.builderMode==='chaosRefined') this.rollSharedBuilder();
    const w=getWave(this.wave);
    const n=w.count*this.opts.waves;
    const gap=w.boss?1.4:clamp(11/n,0.28,0.9);
    for(let i=0;i<n;i++) this.spawnQueue.push({t:0.8+i*gap,kind:'creep'});
    for(let i=0;i<n;i++) this.spawnQueue.push({t:1.2+i*gap,kind:'enemycreep'});
    if((this.hasMutator('miniboss')||this.opts.flag==='bosses')&&this.wave%5===0){
      this.spawnQueue.push({t:2.2,kind:'creep',mini:true});
      this.spawnQueue.push({t:2.2,kind:'enemycreep',mini:true});
    }

    for(const si of this.board.incomingSends){
      const s=SENDS[si];
      for(let k=0;k<s.count;k++) this.spawnQueue.push({t:1.5+k*0.35,kind:'send',send:s,owner:'player'});
    }
    this.board.incomingSends=[];
    if(!this.opts.practice) this.maybeAISend();

    for(const t of this.towers){
      const u=this.fighterFromTower(t);
      t.active=true;
      this.lanes.player.units.push(u);
    }
    if(!this.opts.practice) this.spawnAIDefenders();
    this.emit('waveStart',{wave:this.wave});
  }

  fighterFromTower(t){
    const glass=this.hasMutator('glass'), over=this.hasMutator('overdrive');
    const hp=Math.round(t.hp*(glass?0.65:1));
    const dmg=t.dmg.map(v=>v*(glass?1.25:1));
    const as=t.def.as*(over?1.2:1);
    const u=new UnitEntity({
      x:t.x,y:t.y,homePosition:{x:t.x,y:t.y},role:'defender',owner:'player',kind:'fighter',
      name:t.def.name,glyph:t.glyph,color:t.color,hp,dmg,
      as,range:t.range,dmgType:t.dmgType,armor:t.armor,
      speed:t.range<2?1.7:1.35,energy:t.energy,maxEnergy:t.maxEnergy||0,
      ability:t.ability,towerRef:t,shape:t.def.shape,
      ancient:this.builderId==='ancient',winter:this.builderId==='nature'
    });
    this.applyAbility(u,t.ability,t.upgraded);
    if(this.builderId==='ancient'){ u.maxShield=60; u.shield=60; }
    return u;
  }

  applyAbility(u,ab,upgraded){
    if(!ab) return;
    switch(ab.type){
      case 'evade': u.evade=ab.val; break;
      case 'multi': u.multi=ab.val; break;
      case 'splash': case 'aoeDot': u.splash=ab.val; break;
      case 'blast': u.blast=ab.val; u.blastCost=ab.cost||0; break;
      case 'lifesteal': u.lifesteal=ab.val; break;
      case 'reflect': u.reflect=ab.val; break;
      case 'dr': u.dr=ab.val; u.drAbility=ab.val; break;
      case 'stun': u.stunChance=0.25; break;
      case 'slowOnHit': u.slowOnHit=ab.val; break;
      case 'summon': u.summonOnKill=1; break;
      case 'asBuff': u.asBurstAbility=ab; break;
    }
  }

  spawnAIDefenders(){
    const n=3+Math.floor(this.wave/4);
    for(let i=0;i<n;i++){
      const tier=clamp(1+Math.floor(this.wave/5)+(i%2),1,6);
      const hp=(90+tier*180+this.wave*22)*this.difficulty.hp;
      const dmg=(8+tier*13+this.wave*2.1)*this.difficulty.dmg;
      this.lanes.enemy.units.push(new UnitEntity({
        x:730+(i%3)*46,y:200+(i%3)*95,homePosition:{x:730+(i%3)*46,y:200+(i%3)*95},
        role:'defender',owner:'enemy',kind:'ai',name:'Enemy Fighter',glyph:'⬟',color:'#ff6b6b',
        hp,dmg:[dmg*0.8,dmg*1.2],as:1.05,range:tier>=4?5:1,
        dmgType:['Normal','Piercing','Magic','Siege','Chaos'][tier%5],
        armor:['Light','Armored','Massive','Mechanical'][i%4],speed:1.45
      }));
    }
  }

  maybeAISend(){
    const aggro=this.difficulty.ai;
    this.aiGas+=(18+this.wave*3)*aggro;
    const opts=SENDS.map((s,i)=>({s,i})).filter(x=>x.s.gas<=this.aiGas);
    if(opts.length&&(this.wave%2===0||Math.random()<0.35*aggro)){
      const pick=opts[Math.floor(rnd(0,opts.length))];
      this.aiGas-=pick.s.gas; this.enemyIncome+=pick.s.income;
      for(let k=0;k<pick.s.count;k++)
        this.spawnQueue.push({t:1.6+k*0.4,kind:'aiSend',send:pick.s,owner:'enemy'});
    }
  }

  spawnCreep(w,lane,mini=false){
    const mult=this.opts.waves,boss=w.boss||mini;
    const hp=w.hp*(1+(mult-1)*0.15)*this.difficulty.hp*
      (this.hasMutator('bonanza')?1.15:1)*
      (this.hasMutator('veteran')?1+this.wave*0.02:1)*(mini?2.4:1);
    const dbase=w.bonus*this.difficulty.dmg*(mini?2:1);
    const u=new UnitEntity({
      x:lane==='player'?930:100,y:rnd(220,380),role:'attacker',owner:'enemy',kind:'creep',
      name:mini?'Mini Boss '+w.name:w.name,glyph:w.glyph,
      color:mini?'#ff3d6b':w.color,hp,dmg:[dbase*0.32,dbase*0.48],
      as:1,range:1,dmgType:w.dmgType,armor:w.armor,
      speed:boss?0.5:rnd(1.1,1.45),
      bounty:Math.max(1,Math.round(w.bounty*(1+(mult-1)*0.35)*(mini?3:1))),
      drAbility:w.dr,boss,spellImmune:mini
    });
    this.lanes[lane].units.push(u);
    return u;
  }

  spawnSend(s,owner){
    const lane=owner==='player'?'enemy':'player';
    const u=new UnitEntity({
      x:owner==='player'?520:480,y:rnd(240,360),role:'attacker',owner,kind:'send',
      name:s.name,glyph:s.glyph,color:s.color,hp:s.hp,dmg:s.dmg.slice(),as:s.as,
      range:s.range,dmgType:s.dmgType,armor:s.armor,speed:1.35,bounty:0
    });
    if(s.ability){
      if(s.ability.type==='splash') u.splash=s.ability.val;
      if(s.ability.type==='dr') u.dr=s.ability.val;
    }
    this.lanes[lane].units.push(u);
    return u;
  }

  /* ---------------- main loop ---------------- */
  update(rawDt){
    if(this.paused||this.over) return;
    const dt=Math.min(0.05,rawDt)*this.speed;
    this.time+=dt;
    for(const lane of Object.values(this.lanes)) lane.ss.hitFlash=Math.max(0,lane.ss.hitFlash-dt*3);
    if(this.events.length>60) this.events.splice(0,this.events.length-60);

    EconomyManager.tick(this,dt);
    this.machine.update(dt);

    if(this.currentPhase===Phase.BUILD){
      this.timer-=dt;
      for(const t of this.towers){ t.active=false; t.hp=t.maxHp; t.shield=0; }
      if(this.timer<=0) this.startWave();
      return;
    }
    if(this.currentPhase===Phase.COMBAT){
      this.combatClock+=dt;
      for(let i=this.spawnQueue.length-1;i>=0;i--){
        const s=this.spawnQueue[i];
        if(this.combatClock>=s.t){
          if(s.kind==='creep') this.spawnCreep(getWave(this.wave),'player',s.mini);
          else if(s.kind==='enemycreep') this.spawnCreep(getWave(this.wave),'enemy',s.mini);
          else if(s.kind==='send') this.spawnSend(s.send,'player');
          else if(s.kind==='aiSend') this.spawnSend(s.send,'enemy');
          this.spawnQueue.splice(i,1);
        }
      }
      this.updateLane(this.lanes.player,dt,'player');
      this.updateLane(this.lanes.enemy,dt,'enemy');

      const pending=this.spawnQueue.some(s=>s.kind==='creep'||s.kind==='aiSend'||s.kind==='send');
      const aliveAttackers=this.lanes.player.units.some(u=>u.alive()&&u.role==='attacker');
      if(!pending&&!aliveAttackers&&this.combatClock>2) this.endCombat();
    }
    if(this.currentPhase===Phase.ROUND_END){
      this.updateLane(this.lanes.player,dt,'player');
      this.updateLane(this.lanes.enemy,dt,'enemy');
    }
  }

  endCombat(){
    this.gas=Math.min(this.gas,gasCapFor(this.wave)); // Gas Cap mode
    const gained=this.income;
    this.minerals+=gained; // RoundEndPhase: income distribution
    this.stats.totals.kills+=this.waveKills;
    this.stats.totals.leaks+=this.waveLeaks;
    this.stats.totals.damage+=this.waveDamage;
    this.stats.totals.mineralsEarned+=gained;
    this.stats.perWave.push({
      wave:this.wave, kills:this.waveKills, leaks:this.waveLeaks,
      damage:Math.round(this.waveDamage), income:gained,
      minerals:Math.floor(this.minerals), gas:Math.floor(this.gas),
      ss:Math.floor(this.lanes.player.ss.hp), enemySs:Math.floor(this.lanes.enemy.ss.hp)
    });
    const cleared=this.wave;
    this.wave++;
    this.machine.transition(Phase.ROUND_END);
    this.emit('waveEnd',{wave:cleared,income:this.income});
    /* Endless mode: waves 32+ are generated by getWave(); no forced win. */
  }

  beginNextRound(){
    for(const lane of Object.values(this.lanes)){
      lane.units.length=0; lane.projectiles.length=0; lane.effects.length=0; lane.assistActive=false;
    }
    for(const t of this.towers){ t.active=false; t.hp=t.maxHp; t.shield=0; }
    this.timer=Math.max(ECON.buildTimeMin,ECON.buildTime-this.wave*0.3);
    this.machine.transition(Phase.BUILD);
  }

  finish(win){
    if(this.over) return;
    this.over=true;
    this.machine.transition(Phase.GAMEOVER);
    this.emit('gameOver',{win});
  }

  /* ---------------- combat AI ---------------- */
  updateLane(lane,dt,which){
    const units=lane.units;
    const ss=lane.ss;
    if(ss.regen>0&&ss.hp>0) ss.hp=Math.min(ss.maxHp,ss.hp+ss.regen*dt);
    // The Security System is the only player-controllable attacker in the original.
    ss.cd-=dt;
    if(ss.hp>0&&ss.cd<=0){
      let near=null,nd=7;
      for(const u of units){
        if(!u.alive()||u.role!=='attacker') continue;
        const d=dist(ss,u); if(d<nd){ nd=d; near=u; }
      }
      if(near){
        ss.cd=1;
        this.damage(near,25+ss.damageBonus,ss,lane,false);
        ss.energy=Math.max(0,ss.energy-2);
      }
    }
    for(const u of units){
      if(!u.alive()) continue;
      u.animation+=dt; u.hitFlash=Math.max(0,u.hitFlash-dt*4);
      u.cd-=dt; u.castCd-=dt; u.auraCd-=dt; u.attackCd-=dt;
      u.clearBuffs();
      if(u.maxEnergy) u.energy=Math.min(u.maxEnergy,u.energy+dt*2.2);
      if(u.asBurst>0) u.asBurst-=dt;
      for(const e of u.effects) e.time-=dt;
      u.effects=u.effects.filter(e=>e.time>0);
      let dotDmg=0; for(const e of u.effects) if(e.type==='dot') dotDmg+=e.val*dt;
      if(dotDmg) this.damage(u,dotDmg,null,lane,which,true);
      if(!u.alive()) continue;
      if(u.auraCd<=0){ u.auraCd=0.3; this.applyAuras(u,units,lane); }
    }

    // CombatAI: re-acquire every 0.2s (spec requirement)
    for(const u of units){
      if(!u.alive()) continue;
      u.scanTimer-=dt;
      if(u.scanTimer<=0){
        u.scanTimer=0.2;
        u.target=this.findTarget(u,units);
      }
      if(u.target && !u.target.alive()) u.target=null;
      const target=u.target;
      if(!target){ this.moveTowardObjective(u,lane,dt); continue; }
      const d=dist(u,target);
      if(d<=u.range+0.1){
        if(u.cd<=0){
          u.cd=1/(u.as*(1+u.buff('as')+u.asBurst));
          this.attack(u,target,lane,which);
        }
      } else this.moveToward(u,target,dt);
    }

    for(const p of lane.projectiles){
      // homing projectile: re-aim each tick so fast targets cannot be skipped
      if(p.target&&p.target.alive()){
        const dx=p.target.x-p.x,dy=p.target.y-p.y,d=Math.hypot(dx,dy)||1;
        const step=Math.min(d,460*dt);
        p.x+=dx/d*step; p.y+=dy/d*step;
      } else { p.x+=p.vx*dt; p.y+=p.vy*dt; }
      p.life-=dt; p.trail.push([p.x,p.y]);
      if(p.trail.length>5) p.trail.shift();
      if(p.target&&p.target.alive()&&dist(p,p.target)<14){ this.applyProjectile(p,lane,which); p.life=0; }
    }
    lane.projectiles=lane.projectiles.filter(p=>p.life>0);
    for(const e of lane.effects) e.time-=dt;
    lane.effects=lane.effects.filter(e=>e.time>0);

    units.forEach(u=>{ if(!u.alive()&&!u.dead){ u.dead=true; this.onDeath(u,lane); } });
    for(const u of units) if(u.dead) u.deathTimer-=dt;
    lane.units=units.filter(u=>!u.dead||u.deathTimer>0);
    LaneAssistSystem.update(this,lane);
  }

  applyAuras(u,units,lane){
    const ab=u.ability; if(!ab) return;
    const type=ab.type;
    if(!['auraAs','auraDmg','auraHp','auraHeal','auraEnergy','auraShield','auraDebuff'].includes(type)) return;
    const r2=((ab.range||5)*GRID.cell)**2;
    for(const a of units){
      if(a===u||!a.alive()||a.role!==u.role) continue;
      if((a.x-u.x)**2+(a.y-u.y)**2>r2) continue;
      switch(type){
        case 'auraAs': a.addBuff('as',ab.val,0.5); break;
        case 'auraDmg': a.addBuff('dmg',ab.val,0.5); break;
        case 'auraHp': a.addBuff('hp',ab.val,0.5); break;
        case 'auraHeal': a.hp=Math.min(a.maxHp,a.hp+a.maxHp*ab.val*0.3); break;
        case 'auraEnergy': if(a.maxEnergy) a.energy=Math.min(a.maxEnergy,a.energy+ab.val*0.3); break;
        case 'auraShield': a.maxShield=Math.max(a.maxShield,ab.val); a.shield=Math.min(a.maxShield,a.shield+ab.val*0.02); break;
      }
    }
  }

  findTarget(u,units){
    const mode=u.role==='defender'?this.targeting:'closest';
    const aggro=u.role==='defender'?18:8;
    let best=null,score=-Infinity;
    for(const o of units){
      if(!o.alive()||!u.isHostile(o)) continue;
      const d=dist(u,o);
      if(d>=aggro*GRID.cell) continue;
      let s;
      switch(mode){
        case 'lowestHp':  s=-o.hp; break;
        case 'highestHp': s=o.hp; break;
        case 'lowestPct': s=-o.hp/o.maxHp; break;
        case 'strongest': s=(o.dmg[0]+o.dmg[1])/2; break;
        default: s=-d;
      }
      if(s>score){ score=s; best=o; }
    }
    return best;
  }

  moveToward(u,t,dt){
    const dx=t.x-u.x,dy=t.y-u.y,d=Math.hypot(dx,dy)||1;
    const spd=u.speed*(1-u.buff('slow'));
    u.x+=dx/d*spd*dt*55; u.y+=dy/d*spd*dt*55;
    u.y=clamp(u.y,150,450); u.facing=Math.atan2(dy,dx);
  }

  moveTowardObjective(u,lane,dt){
    let goalX,goalY=300;
    if(u.role==='defender'){
      // fighters march toward the nearest live threat, then hold the far end of the lane
      let near=null,nd=1e9;
      for(const o of lane.units){
        if(!o.alive()||!u.isHostile(o)) continue;
        const d=dist(u,o); if(d<nd){nd=d;near=o;}
      }
      if(near){ goalX=near.x; goalY=near.y; }
      else goalX=(lane.side==='player'?880:120);
    } else goalX=(lane.side==='player'?70:930);
    const dx=goalX-u.x,dy=goalY-u.y,d=Math.hypot(dx,dy)||1;
    const spd=u.speed*(1-u.buff('slow'));
    u.x+=dx/d*spd*dt*55; u.y+=dy/d*spd*dt*55; u.facing=Math.atan2(dy,dx);
    if(u.role==='attacker'&&d<28) this.attackSS(u,lane);
  }

  attack(u,target,lane,which){
    const ab=u.ability;
    if(ab&&!target.spellImmune&&u.energy>=(ab.cost||0)&&u.castCd<=0&&
       ['dot','stun','amp','blast','asBuff','aoeDot','shield'].includes(ab.type)){
      let cast=false;
      if(ab.type==='dot'){
        target.addBuff('dot',ab.val,ab.dur); target.addBuff('slow',0.4,ab.dur);
        target.effects.push({type:'dot',val:ab.val,time:ab.dur,color:'#b07cff'}); cast=true;
      }
      if(ab.type==='stun'){ target.addBuff('slow',0.85,ab.dur||1); cast=true; }
      if(ab.type==='amp'){ target.addBuff('amp',ab.val,ab.dur); cast=true; }
      if(ab.type==='blast'){ u.blastPending=ab.val; cast=true; }
      if(ab.type==='asBuff'){ u.asBurst=ab.val; cast=true; }
      if(ab.type==='aoeDot'){ this.areaDamage(target.x,target.y,(ab.range||6)*GRID.cell,ab.val*4,lane,which,u); cast=true; }
      if(ab.type==='shield'){
        let low=null,lv=1;
        for(const a of lane.units) if(a.alive()&&a.role===u.role&&a.hp/a.maxHp<lv){lv=a.hp/a.maxHp;low=a;}
        if(low){ low.shield=Math.min(120,low.shield+80); cast=true; }
      }
      if(cast){ u.energy-=(ab.cost||0); u.castCd=ab.type==='dot'?3:1.4; }
    }
    if(u.stunChance&&Math.random()<u.stunChance) target.addBuff('slow',0.8,0.8);
    if(u.slowOnHit) target.addBuff('slow',u.slowOnHit,3);
    if(u.winter) target.addBuff('slow',0.05,3); // Winter's Grasp stacks to 15%

    let base=rnd(u.dmg[0],u.dmg[1])*(1+u.buff('dmg'));
    if(u.blastPending){ base+=u.blastPending; u.blastPending=0; }
    if(u.range>2.2||u.kind==='ai'){
      const dx=target.x-u.x,dy=target.y-u.y,d=Math.hypot(dx,dy)||1;
      lane.projectiles.push({x:u.x,y:u.y,vx:dx/d*420,vy:dy/d*420,target,dmg:base,
        dmgType:u.dmgType,owner:u.owner,source:u,life:2,color:u.color,trail:[]});
    } else this.damage(target,base,u,lane,which);
    if(u.splash) this.areaDamage(target.x,target.y,u.splash*4*GRID.cell,base*u.splash*0.8,lane,which,u,target);
  }

  applyProjectile(p,lane,which){
    this.damage(p.target,p.dmg,p.source,lane,which);
    if(p.source&&p.source.splash)
      this.areaDamage(p.target.x,p.target.y,p.source.splash*4*GRID.cell,p.dmg*p.source.splash*0.8,lane,which,p.source,p.target);
  }

  areaDamage(x,y,r,base,lane,which,source,exclude){
    const r2=r*r;
    for(const a of lane.units){
      if(!a.alive()||a===exclude) continue;
      if(!source||source.isHostile(a))
        if((a.x-x)**2+(a.y-y)**2<=r2) this.damage(a,base,source,lane,which);
    }
  }

  damage(target,amount,source,lane,which,silent){
    if(!target||!target.alive()) return 0;
    if(target.evade&&!silent&&Math.random()<target.evade){
      this.float(lane,target.x,target.y,'MISS','#fff'); return 0;
    }
    const dr=target.drAbility||target.dr||0;
    const dmg=DamageCalculator.calculate(amount,source?source.dmgType:'Normal',target.armor,
      (1-dr)*(1+target.buff('amp')));
    // Shield absorbs first; only the remainder reaches HP (parity with MP).
    const absorbed=Math.min(target.shield,dmg);
    target.shield-=absorbed;
    target.hp-=dmg-absorbed;
    target.hitFlash=1;
    if(source) target.lastAttacker=source;
    if(!silent&&Math.random()<0.22) this.float(lane,target.x,target.y,Math.round(dmg),(source&&source.color)||'#fff');
    if(source&&source.owner==='player'){ this.damageDealt+=dmg; this.waveDamage+=dmg; }
    if(source&&source.lifesteal&&source.alive()) source.hp=Math.min(source.maxHp,source.hp+dmg*source.lifesteal);
    if(target.reflect&&source&&!silent&&Math.random()<target.reflect) this.damage(source,dmg*0.5,target,lane,which,true);
    return dmg;
  }

  attackSS(u,lane){
    if(u.attackCd>0) return;
    u.attackCd=0.8;
    if(this.opts.practice&&lane.side==='enemy') return;
    const dmg=lane.ss.takeDamage(rnd(u.dmg[0],u.dmg[1]),u.dmgType);
    this.float(lane,lane.ss.x+40,lane.ss.y-20,Math.round(dmg),'#ff5b5b');
    lane.effects.push({type:'ring',x:lane.ss.x,y:lane.ss.y,r:30,time:0.35,color:'#ff5b5b'});
    if(lane.ss.hp<=0){ this.finish(lane.side==='enemy'); return; }
    if(u.kind==='creep'&&lane.side==='player'){
      if(!u.leaked){ u.leaked=true; this.leaks++; this.waveLeaks++; this.workerSlow=2.5; this.emit('leak',{name:u.name}); }
    } else if(lane.side==='player'&&u.owner==='enemy'){
      this.emit('sendHit',{name:u.name});
    }
    // Attackers that reach the Security System are consumed by the impact;
    // otherwise leaked creeps would stand there forever and waves never end.
    if(u.role==='attacker') u.hp=0;
  }


  float(lane,x,y,text,color){
    lane.effects.push({type:'text',x,y,text:String(text),color,time:0.75,vy:-22});
  }

  onDeath(u,lane){
    lane.effects.push({type:'ring',x:u.x,y:u.y,r:16,time:0.3,color:u.color});
    if(u.role==='defender'){
      // Ancestry: Ancient units assimilate 8% of a slain foe's max HP as shields.
      if(u.lastAttacker&&u.lastAttacker.ancient){
        const a=u.lastAttacker;
        a.maxShield+=u.maxHp*0.08; a.shield=Math.min(a.maxShield,a.shield+u.maxHp*0.08);
      }
      // Winter's Grasp: an ally's death entangles a random hostile for 2s.
      if(u.winter||this.builderId==='nature'){
        const foes=lane.units.filter(o=>o.alive()&&o.role!==u.role);
        if(foes.length) foes[Math.floor(Math.random()*foes.length)].addBuff('slow',0.8,2);
      }
    }
    if(u.role==='attacker'&&u.kind==='creep'&&u.bounty>0&&u.lastAttacker&&u.lastAttacker.owner==='player'){
      this.minerals+=u.bounty; this.kills++; this.waveKills++;
    }
    // Hourglass: creeps that leaked into the player lane feed the enemy income,
    // whether the Security System or a surviving defender finished them off.
    if(u.role==='attacker'&&lane.side==='player'&&u.leaked&&u.bounty>0)
      this.enemyIncome+=u.bounty*0.25;
    if(u.summonOnKill){
      for(let i=0;i<u.summonOnKill;i++){
        const s=new UnitEntity({x:u.x,y:u.y,role:'defender',owner:u.owner,kind:'summon',
          name:'Skeleton',glyph:'☠',color:'#c9b6e8',hp:60,dmg:[8,12],as:1.2,
          range:1,armor:'Light',speed:1.9,summoned:true});
        lane.units.push(s);
      }
    }
  }
}
