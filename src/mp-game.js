/* ============================================================
   Authoritative 8-player game (4v4) for Squadron TD Pro Edition.
   Runs only on the server. Clients receive snapshots and send commands.
   Reuses the same UnitEntity / DamageCalculator / PlayerBoard primitives
   as the single-player engine.
   ============================================================ */
import { WAVES, SENDS, ECON, BUILDERS, getBuilder } from './data.js';
import { Phase, GRID, UnitEntity, DamageCalculator, SecuritySystem, PlayerBoard } from './engine.js';

const rnd=(a,b)=>a+Math.random()*(b-a);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

export class MPGame {
  constructor(){
    this.players=[];
    this.teams={
      A:{id:'A',ss:new SecuritySystem('player'),income:0,gas:0},
      B:{id:'B',ss:new SecuritySystem('enemy'),income:0,gas:0}
    };
    this.teams.A.ss.x=70; this.teams.B.ss.x=930;
    this.lanes={};
    this.phase=Phase.LOBBY;
    this.phaseTime=0;
    this.wave=1;
    this.timer=ECON.buildTime;
    this.time=0;
    this.combatClock=0;
    this.spawnQueue=[];
    this.events=[];
    this.chat=[];
    this.over=false;
    this.winner=null;
    this.nextId=1;
    this.botTimer=0;
  }

  emit(type,data){ this.events.push({type,data,t:Math.round(this.time*100)/100}); if(this.events.length>200) this.events.shift(); }
  get humanCount(){ return this.players.filter(p=>!p.bot).length; }

  addPlayer(name,builderId='ghost',bot=false){
    if(this.players.length>=8) return null;
    if(this.phase!==Phase.LOBBY&&!bot) return null;
    const team=this.players.length%2===0?'A':'B';
    const p={
      id:'p'+this.nextId++, name:name||('Player '+this.nextId), team,
      builderId:builderId||'ghost', builder:getBuilder(builderId||'ghost'),
      ready:!!bot, bot:!!bot, connected:!bot,
      board:new PlayerBoard(team==='A'?'player':'enemy'),
      lastSeen:Date.now(), sends:[], leaks:0, kills:0
    };
    this.players.push(p);
    this.lanes[p.id]={
      id:p.id,playerId:p.id,team,side:team==='A'?'player':'enemy',
      ss:this.teams[team].ss,
      ssX:team==='A'?70:930, spawnX:team==='A'?930:100,
      units:[],projectiles:[],effects:[],assistActive:false
    };
    this.emit('join',{id:p.id,name:p.name,team});
    return p;
  }

  removePlayer(id){
    const i=this.players.findIndex(p=>p.id===id);
    if(i<0) return;
    this.players.splice(i,1);
    delete this.lanes[id];
    this.emit('leave',{id});
    if(this.phase!==Phase.LOBBY&&this.players.filter(p=>!p.bot).length===0){ this.over=true; this.phase=Phase.GAMEOVER; }
  }

  rejoin(id,name){
    const p=this.players.find(x=>x.id===id);
    if(!p||p.bot) return null;
    p.connected=true; p.lastSeen=Date.now();
    if(name) p.name=String(name).slice(0,20);
    this.emit('rejoin',{id:p.id,name:p.name,team:p.team});
    return p;
  }

  say(id,name,text){
    const p=this.players.find(x=>x.id===id);
    if(!p) return null;
    const msg={id,team:p.team,name:String(name||p.name).slice(0,20),
      text:String(text||'').slice(0,200),t:Math.round(this.time)};
    this.chat.push(msg);
    if(this.chat.length>50) this.chat.shift();
    this.emit('chat',msg);
    return msg;
  }

  setReady(id,ready){
    const p=this.players.find(x=>x.id===id); if(!p||p.bot) return;
    p.ready=!!ready; p.lastSeen=Date.now();
    this.emit('ready',{id,ready:p.ready});
  }

  fillBots(){
    while(this.players.length<8) this.addPlayer('BOT-'+(this.players.length+1),BUILDERS[Math.floor(rnd(0,BUILDERS.length))].id,true);
  }

  start(){
    if(this.phase!==Phase.LOBBY) return false;
    if(this.players.length<2) return false;
    this.fillBots();
    this.phase=Phase.BUILD;
    this.phaseTime=0;
    this.timer=ECON.buildTime;
    this.emit('start',{players:this.players.length});
    return true;
  }

  teamOf(id){ const p=this.players.find(x=>x.id===id); return p?p.team:null; }

  /* ---------------- commands ---------------- */
  cmd(pid,type,args={}){
    const p=this.players.find(x=>x.id===pid);
    if(!p) return {ok:false,msg:'Unknown player'};
    p.lastSeen=Date.now();
    const b=p.board;
    const build=this.phase===Phase.BUILD;
    switch(type){
      case 'place': {
        if(!build) return this.no(p,'Build during the build phase.');
        const {col,row,tier}=args;
        if(col<0||col>=GRID.cols||row<0||row>=GRID.rows) return this.no(p,'Invalid cell.');
        if(b.cell(col,row).tower) return this.no(p,'Cell occupied.');
        const bp=p.builder.towers[tier]; if(!bp) return this.no(p,'Unknown tower.');
        if(b.minerals<bp.cost) return this.no(p,'Not enough minerals.');
        if(b.supplyLeft<bp.supply) return this.no(p,'Not enough supply.');
        b.minerals-=bp.cost; b.supplyUsed+=bp.supply;
        const x=GRID.x0+col*GRID.cell+GRID.cell/2, y=GRID.y0+row*GRID.cell+GRID.cell/2;
        const t={uid:Math.floor(rnd(1,1e9)),def:bp,tier:bp.tier,col,row,x,y,
          hp:bp.hp,maxHp:bp.hp,upgraded:false,shield:0,energy:bp.energy||0,
          maxEnergy:bp.energy||0,ability:bp.ability,dmg:bp.dmg.slice(),range:bp.range,
          dmgType:bp.dmgType,armor:bp.armor,color:bp.color,glyph:bp.glyph,active:false};
        b.cell(col,row).tower=t; b.towers.push(t);
        this.emit('build',{player:p.id});
        return {ok:true};
      }
      case 'upgrade': {
        if(!build) return this.no(p,'Upgrade during the build phase.');
        const t=b.towers.find(x=>x.uid===args.uid); if(!t||t.upgraded||b.minerals<t.def.upCost) return this.no(p,'Cannot upgrade.');
        b.minerals-=t.def.upCost; t.upgraded=true; t.maxHp=t.def.upHp; t.hp=t.maxHp;
        t.dmg=t.def.upDmg.slice(); t.energy=t.def.upEnergy??t.energy;
        t.ability=t.def.upgradeAbility||t.def.ability;
        if(t.def.upRange) t.range=t.def.upRange;
        this.emit('upgrade',{player:p.id}); return {ok:true};
      }
      case 'sell': {
        if(!build) return this.no(p,'Sell during the build phase.');
        const i=b.towers.findIndex(x=>x.uid===args.uid); if(i<0) return this.no(p,'Unknown tower.');
        const t=b.towers[i];
        const refund=Math.round((t.def.cost+(t.upgraded?t.def.upCost:0))*ECON.sellRefund);
        b.minerals+=refund; b.supplyUsed-=t.def.supply; b.towers.splice(i,1);
        if(b.cell(t.col,t.row)) b.cell(t.col,t.row).tower=null;
        this.emit('sell',{player:p.id,refund}); return {ok:true,refund};
      }
      case 'worker': {
        if(!build) return this.no(p,'Build workers during the build phase.');
        if(b.minerals<b.workerCost) return this.no(p,'Not enough minerals.');
        b.minerals-=b.workerCost; b.workers++; b.workerCost+=ECON.workerCostStep;
        return {ok:true};
      }
      case 'gas': case 'speed': case 'supply': {
        if(!build) return this.no(p,'Build phase only.');
        const key=type==='gas'?'gasLevel':type==='speed'?'speedLevel':null;
        if(type==='supply'){
          if(b.supplyMax>=ECON.maxSupply) return this.no(p,'Supply maxed.');
          const c=ECON.supplyUpgradeCost+(b.supplyMax-ECON.startSupply)/ECON.supplyPerUpgrade*ECON.supplyUpgradeStep;
          if(b.minerals<c) return this.no(p,'Not enough minerals.');
          b.minerals-=c; b.supplyMax=Math.min(ECON.maxSupply,b.supplyMax+ECON.supplyPerUpgrade);
        } else {
          const c=type==='gas'?ECON.gasUpgradeCost+b.gasLevel*ECON.gasUpgradeStep:ECON.speedUpgradeCost+b.speedLevel*ECON.speedUpgradeStep;
          if(b.minerals<c) return this.no(p,'Not enough minerals.');
          b.minerals-=c; b[key]++;
        }
        return {ok:true};
      }
      case 'ss': {
        const c=ECON.ssUpgradeCost+b.ssLevel*ECON.ssUpgradeStep;
        if(b.gas<c) return this.no(p,'Not enough gas.');
        b.gas-=c; b.ssLevel++;
        const ss=this.teams[p.team].ss; ss.maxHp+=ECON.ssUpgradeHp; ss.hp+=ECON.ssUpgradeHp;
        b.income+=4; return {ok:true};
      }
      case 'send': {
        const s=SENDS[args.index]; if(!s||b.gas<s.gas) return this.no(p,'Not enough gas.');
        b.gas-=s.gas; b.income+=s.income; p.sends.push(args.index);
        this.emit('send',{player:p.id,index:args.index}); return {ok:true};
      }
      case 'target': { p.targeting=args.mode||'closest'; return {ok:true}; }
      case 'start': {
        if(!build) return this.no(p,'Already in combat.');
        this.startCombat(); return {ok:true};
      }
    }
    return {ok:false,msg:'Unknown command'};
  }

  no(p,msg){ this.emit('error',{player:p.id,msg}); return {ok:false,msg}; }

  /* ---------------- round flow ---------------- */
  startCombat(){
    if(this.phase!==Phase.BUILD) return;
    this.phase=Phase.COMBAT; this.phaseTime=0; this.combatClock=0; this.spawnQueue=[];
    const w=WAVES[this.wave-1];
    const n=w.count;
    const gap=w.boss?1.4:clamp(11/n,0.28,0.9);
    for(const lane of Object.values(this.lanes)){
      for(let i=0;i<n;i++) this.spawnQueue.push({t:0.8+i*gap,kind:'creep',lane:lane.id});
      for(const p of this.players){
        if(p.team!==lane.team) continue;
        for(const si of p.sends){
          const s=SENDS[si];
          for(let k=0;k<s.count;k++) this.spawnQueue.push({t:1.5+k*0.35,kind:'send',lane:lane.id,send:s,owner:p.id});
        }
        p.sends=[];
      }
    }
    for(const p of this.players){
      const lane=this.lanes[p.id];
      for(const t of p.board.towers){
        const u=new UnitEntity({
          x:t.x,y:t.y,homePosition:{x:t.x,y:t.y},role:'defender',owner:p.id,team:p.team,
          kind:'fighter',name:t.def.name,glyph:t.glyph,color:t.color,hp:t.hp,
          dmg:t.dmg.slice(),as:t.def.as,range:t.range,dmgType:t.def.dmgType,
          armor:t.armor,speed:t.range<2?1.7:1.35,energy:t.energy||0,
          maxEnergy:t.maxEnergy||0,ability:t.ability,towerRef:t
        });
        lane.units.push(u);
      }
    }
    this.emit('waveStart',{wave:this.wave});
  }

  endCombat(){
    for(const p of this.players) p.board.minerals+=p.board.income;
    this.wave++;
    this.phase=Phase.ROUND_END; this.phaseTime=0;
    this.emit('waveEnd',{wave:this.wave-1});
    if(this.wave>WAVES.length) this.finish(this.teams.A.ss.hp>=this.teams.B.ss.hp?'A':'B');
  }

  beginNextRound(){
    for(const lane of Object.values(this.lanes)){
      lane.units.length=0; lane.projectiles.length=0; lane.effects.length=0; lane.assistActive=false;
    }
    this.timer=Math.max(ECON.buildTimeMin,ECON.buildTime-this.wave*0.3);
    this.phase=Phase.BUILD; this.phaseTime=0;
  }

  finish(team){
    this.over=true; this.winner=team; this.phase=Phase.GAMEOVER;
    this.emit('gameOver',{team});
  }

  /* ---------------- tick ---------------- */
  tick(rawDt){
    if(this.over||this.phase===Phase.LOBBY) return;
    const dt=Math.min(0.1,rawDt);
    this.time+=dt; this.phaseTime+=dt;

    for(const p of this.players){
      if(p.bot) this.botTick(p,dt);
      p.gasAcc=(p.gasAcc||0)+dt;
      while(p.gasAcc>=1){
        p.gasAcc-=1;
        const b=p.board;
        const slow=b.workerSlow>0?0.5:1;
        b.gas+=b.workers*ECON.gasPerWorker*(1+b.gasLevel*ECON.gasUpgradeBonus)*
          (1+b.speedLevel*ECON.speedPerLevel)*slow;
        if(b.workerSlow>0) b.workerSlow=Math.max(0,b.workerSlow-1);
      }
    }

    if(this.phase===Phase.BUILD){
      this.timer-=dt;
      for(const p of this.players) for(const t of p.board.towers){ t.active=false; t.hp=t.maxHp; t.shield=0; }
      if(this.timer<=0) this.startCombat();
      return;
    }
    if(this.phase===Phase.COMBAT){
      this.combatClock+=dt;
      for(let i=this.spawnQueue.length-1;i>=0;i--){
        const s=this.spawnQueue[i];
        if(this.combatClock>=s.t){
          if(s.kind==='creep') this.spawnCreep(s.lane,WAVES[this.wave-1]);
          else if(s.kind==='send') this.spawnSend(s.lane,s.send,s.owner);
          this.spawnQueue.splice(i,1);
        }
      }
      for(const lane of Object.values(this.lanes)) this.updateLane(lane,dt);
      const pending=this.spawnQueue.length>0;
      const alive=Object.values(this.lanes).some(l=>l.units.some(u=>u.alive()&&u.role==='attacker'));
      if(!pending&&!alive&&this.combatClock>2) this.endCombat();
    } else if(this.phase===Phase.ROUND_END){
      for(const lane of Object.values(this.lanes)) this.updateLane(lane,dt);
      if(this.phaseTime>=2.2) this.beginNextRound();
    }
  }

  spawnCreep(laneId,w){
    const lane=this.lanes[laneId]; if(!lane) return;
    const u=new UnitEntity({
      x:lane.spawnX,y:rnd(220,380),role:'attacker',owner:'enemy',team:lane.team==='A'?'B':'A',
      kind:'creep',name:w.name,glyph:w.glyph,color:w.color,hp:w.hp,
      dmg:[w.bonus*0.32,w.bonus*0.48],as:1,range:1,dmgType:w.dmgType,armor:w.armor,
      speed:w.boss?0.5:rnd(1.1,1.45),bounty:w.bounty,drAbility:w.dr,boss:w.boss,laneId
    });
    lane.units.push(u);
  }

  spawnSend(laneId,s,owner){
    const lane=this.lanes[laneId]; if(!lane) return;
    const u=new UnitEntity({
      x:lane.spawnX,y:rnd(240,360),role:'attacker',owner,team:this.teamOf(owner),
      kind:'send',name:s.name,glyph:s.glyph,color:s.color,hp:s.hp,dmg:s.dmg.slice(),
      as:s.as,range:s.range,dmgType:s.dmgType,armor:s.armor,speed:1.35,laneId
    });
    if(s.ability&&s.ability.type==='splash') u.splash=s.ability.val;
    lane.units.push(u);
  }

  updateLane(lane,dt){
    const units=lane.units;
    for(const u of units){
      if(!u.alive()) continue;
      u.animation+=dt; u.hitFlash=Math.max(0,u.hitFlash-dt*4);
      u.cd-=dt; u.castCd-=dt; u.auraCd-=dt; u.attackCd-=dt; u.scanTimer-=dt;
      u.clearBuffs();
      if(u.maxEnergy) u.energy=Math.min(u.maxEnergy,u.energy+dt*2.2);
      if(u.asBurst>0) u.asBurst-=dt;
      for(const e of u.effects) e.time-=dt;
      u.effects=u.effects.filter(e=>e.time>0);
      let dot=0; for(const e of u.effects) if(e.type==='dot') dot+=e.val*dt;
      if(dot) this.damage(u,dot,null,lane,true);
      if(!u.alive()) continue;
      if(u.auraCd<=0){ u.auraCd=0.3; this.applyAuras(u,units,lane); }
      if(u.scanTimer<=0){ u.scanTimer=0.2; u.target=this.findTarget(u,units); }
      if(u.target&&!u.target.alive()) u.target=null;
      const t=u.target;
      if(!t){ this.moveObjective(u,lane,dt); continue; }
      const d=dist(u,t);
      if(d<=u.range+0.1){
        if(u.cd<=0){ u.cd=1/u.as; this.attack(u,t,lane); }
      } else this.moveToward(u,t,dt);
    }
    for(const pr of lane.projectiles){
      if(pr.target&&pr.target.alive()){
        const dx=pr.target.x-pr.x,dy=pr.target.y-pr.y,d=Math.hypot(dx,dy)||1;
        const step=Math.min(d,460*dt); pr.x+=dx/d*step; pr.y+=dy/d*step;
      } else { pr.x+=pr.vx*dt; pr.y+=pr.vy*dt; }
      pr.life-=dt; pr.trail.push([pr.x,pr.y]); if(pr.trail.length>5) pr.trail.shift();
      if(pr.target&&pr.target.alive()&&dist(pr,pr.target)<14){ this.damage(pr.target,pr.dmg,pr.source,lane); pr.life=0; }
    }
    lane.projectiles=lane.projectiles.filter(p=>p.life>0);
    for(const e of lane.effects) e.time-=dt;
    lane.effects=lane.effects.filter(e=>e.time>0);
    units.forEach(u=>{ if(!u.alive()&&!u.dead){ u.dead=true; this.onDeath(u,lane); } });
    for(const u of units) if(u.dead) u.deathTimer=(u.deathTimer||0.45)-dt;
    lane.units=lane.units.filter(u=>!u.dead||u.deathTimer>0);
    this.assist(lane);
  }

  applyAuras(u,units,lane){
    const ab=u.ability; if(!ab) return;
    if(!['auraAs','auraDmg','auraHp','auraHeal','auraEnergy','auraShield'].includes(ab.type)) return;
    const r2=(ab.range||5)**2;
    for(const a of units){
      if(a===u||!a.alive()||a.role!==u.role) continue;
      if((a.x-u.x)**2+(a.y-u.y)**2>r2) continue;
      if(ab.type==='auraAs') a.addBuff('as',ab.val,0.5);
      else if(ab.type==='auraDmg') a.addBuff('dmg',ab.val,0.5);
      else if(ab.type==='auraHp') a.addBuff('hp',ab.val,0.5);
      else if(ab.type==='auraHeal') a.hp=Math.min(a.maxHp,a.hp+a.maxHp*ab.val*0.3);
      else if(ab.type==='auraEnergy'&&a.maxEnergy) a.energy=Math.min(a.maxEnergy,a.energy+ab.val*0.3);
      else if(ab.type==='auraShield'){ a.maxShield=Math.max(a.maxShield,ab.val); a.shield=Math.min(a.maxShield,a.shield+ab.val*0.02); }
    }
  }

  findTarget(u,units){
    let best=null,score=-Infinity;
    for(const o of units){
      if(!o.alive()||o.role===u.role) continue;
      const d=dist(u,o); if(d>(u.role==='defender'?18:8)) continue;
      const s=-d;
      if(s>score){ score=s; best=o; }
    }
    return best;
  }

  moveToward(u,t,dt){
    const dx=t.x-u.x,dy=t.y-u.y,d=Math.hypot(dx,dy)||1,spd=u.speed*(1-u.buff('slow'));
    u.x+=dx/d*spd*dt*55; u.y+=dy/d*spd*dt*55;
    u.y=clamp(u.y,150,450); u.facing=Math.atan2(dy,dx);
  }

  moveObjective(u,lane,dt){
    let gx,gy=300;
    if(u.role==='defender'){
      let near=null,nd=1e9;
      for(const o of lane.units){ if(!o.alive()||o.role===u.role) continue; const d=dist(u,o); if(d<nd){nd=d;near=o;} }
      gx=near?near.x:lane.spawnX; gy=near?near.y:300;
    } else gx=lane.ssX;
    const dx=gx-u.x,dy=gy-u.y,d=Math.hypot(dx,dy)||1,spd=u.speed*(1-u.buff('slow'));
    u.x+=dx/d*spd*dt*55; u.y+=dy/d*spd*dt*55; u.facing=Math.atan2(dy,dx);
    if(u.role==='attacker'&&d<28) this.attackSS(u,lane);
  }

  attack(u,t,lane){
    const ab=u.ability;
    if(ab&&!t.spellImmune&&u.energy>=(ab.cost||0)&&u.castCd<=0&&['dot','stun','amp','blast','asBuff'].includes(ab.type)){
      let cast=false;
      if(ab.type==='dot'){ t.addBuff('dot',ab.val,ab.dur); t.addBuff('slow',0.4,ab.dur); t.effects.push({type:'dot',val:ab.val,time:ab.dur,color:'#b07cff'}); cast=true; }
      if(ab.type==='stun'){ t.addBuff('slow',0.85,ab.dur||1); cast=true; }
      if(ab.type==='amp'){ t.addBuff('amp',ab.val,ab.dur); cast=true; }
      if(ab.type==='blast'){ u.blastPending=ab.val; cast=true; }
      if(ab.type==='asBuff'){ u.asBurst=ab.val; cast=true; }
      if(cast){ u.energy-=ab.cost||0; u.castCd=1.4; }
    }
    let dmg=rnd(u.dmg[0],u.dmg[1])*(1+u.buff('dmg'));
    if(u.blastPending){ dmg+=u.blastPending; u.blastPending=0; }
    if(u.range>2.2){
      const dx=t.x-u.x,dy=t.y-u.y,d=Math.hypot(dx,dy)||1;
      lane.projectiles.push({x:u.x,y:u.y,vx:dx/d*420,vy:dy/d*420,target:t,dmg,dmgType:u.dmgType,
        source:u,life:2,color:u.color,trail:[]});
    } else this.damage(t,dmg,u,lane);
    if(u.splash) this.area(t.x,t.y,u.splash*4,dmg*u.splash*0.8,lane,u,t);
  }

  area(x,y,r,dmg,lane,source,exclude){
    const r2=r*r;
    for(const a of lane.units){
      if(!a.alive()||a===exclude) continue;
      if(source&&source.role!==a.role&&(a.x-x)**2+(a.y-y)**2<=r2) this.damage(a,dmg,source,lane);
    }
  }

  damage(t,amount,source,lane,silent){
    if(!t||!t.alive()) return 0;
    if(t.evade&&!silent&&Math.random()<t.evade) return 0;
    const dmg=DamageCalculator.calculate(amount,source?source.dmgType:'Normal',t.armor,
      (1-(t.drAbility||t.dr||0))*(1+t.buff('amp')));
    if(t.shield>0) t.shield=Math.max(0,t.shield-dmg);
    t.hp-=dmg; t.hitFlash=1;
    if(source) t.lastAttacker=source;
    if(source&&source.lifesteal&&source.alive()) source.hp=Math.min(source.maxHp,source.hp+dmg*source.lifesteal);
    return dmg;
  }

  attackSS(u,lane){
    if(u.attackCd>0) return;
    u.attackCd=0.8;
    const ss=lane.ss;
    const dmg=DamageCalculator.calculate(rnd(u.dmg[0],u.dmg[1]),u.dmgType,ss.armor);
    ss.hp=Math.max(0,ss.hp-dmg); ss.hitFlash=1;
    lane.effects.push({type:'ring',x:lane.ssX,y:300,r:30,time:0.35,color:'#ff5b5b'});
    if(ss.hp<=0){ this.finish(lane.team==='A'?'B':'A'); return; }
    if(u.kind==='creep'&&lane.team==='A'){
      const p=this.players.find(x=>x.id===lane.playerId);
      if(p){ p.leaks++; p.board.workerSlow=2.5; }
    }
  }

  onDeath(u,lane){
    lane.effects.push({type:'ring',x:u.x,y:u.y,r:16,time:0.3,color:u.color});
    if(u.kind==='creep'&&u.bounty>0&&u.lastAttacker){
      const killer=this.players.find(x=>x.id===u.lastAttacker.owner);
      if(killer){ killer.board.minerals+=u.bounty; killer.kills++; }
    }
    if(u.summonOnKill){
      lane.units.push(new UnitEntity({x:u.x,y:u.y,role:u.role,owner:u.owner,team:u.team,
        kind:'summon',name:'Skeleton',glyph:'☠',color:'#c9b6e8',hp:60,dmg:[8,12],as:1.2,
        range:1,armor:'Light',speed:1.9,summoned:true,laneId:lane.id}));
    }
  }

  assist(lane){
    const attackers=lane.units.some(u=>u.alive()&&u.role==='attacker');
    if(attackers){ lane.assistActive=false; return; }
    if(!lane.assistActive&&lane.units.length){ lane.assistActive=true; this.emit('assist',{lane:lane.id}); }
    if(lane.assistActive){
      const gx=lane.team==='A'?120:880;
      for(const u of lane.units){
        if(!u.alive()||u.role!=='defender'||u.summoned) continue;
        if(Math.abs(u.x-gx)>40){ u.x+=(gx-u.x)*0.06; u.y+=(300-u.y)*0.06; }
      }
    }
  }

  /* ---------------- simple bots ---------------- */
  botTick(p,dt){
    if(this.phase!==Phase.BUILD) return;
    this.botTimer+=dt;
    if(this.botTimer<1.2) return;
    this.botTimer=0;
    const b=p.board;
    if(b.minerals>=b.workerCost&&b.workers<6) this.cmd(p.id,'worker');
    if(b.workers>=2&&b.gas>=SENDS[0].gas&&Math.random()<0.4) this.cmd(p.id,'send',{index:Math.floor(rnd(0,4))});
    if(b.gas>=ECON.ssUpgradeCost) this.cmd(p.id,'ss');
    if(b.minerals>60&&b.towers.length<12){
      const idx=b.towers.length;
      const col=idx%GRID.cols,row=Math.floor(idx/GRID.cols)%GRID.rows;
      const tier=clamp(Math.floor(this.wave/3),0,5);
      this.cmd(p.id,'place',{col,row,tier});
    }
  }

  /* ---------------- snapshot ---------------- */
  snapshot(forPlayer=null){
    const compactUnits=units=>units.map(u=>({
      uid:u.uid,x:Math.round(u.x),y:Math.round(u.y),hp:Math.round(u.hp),maxHp:u.maxHp,
      shield:Math.round(u.shield||0),maxShield:u.maxShield||0,role:u.role,owner:u.owner,
      name:u.name,glyph:u.glyph,color:u.color,boss:u.boss,kind:u.kind,
      dmg:[Math.round(u.dmg[0]),Math.round(u.dmg[1])],dead:u.dead,deathTimer:u.deathTimer||0,
      facing:u.facing||0,hitFlash:u.hitFlash||0,
      buffs:u.buffs.filter(b=>b.time>0).map(b=>b.type)
    }));
    return {
      phase:this.phase,wave:this.wave,timer:Math.max(0,Math.round(this.timer*10)/10),
      time:Math.round(this.time*100)/100,over:this.over,winner:this.winner,
      ss:{A:{hp:Math.round(this.teams.A.ss.hp),maxHp:this.teams.A.ss.maxHp},
          B:{hp:Math.round(this.teams.B.ss.hp),maxHp:this.teams.B.ss.maxHp}},
      players:this.players.map(p=>({
        id:p.id,name:p.name,team:p.team,builderId:p.builderId,ready:p.ready,bot:p.bot,
        minerals:Math.floor(p.board.minerals),gas:Math.floor(p.board.gas),income:p.board.income,
        supplyUsed:p.board.supplyUsed,supplyMax:p.board.supplyMax,workers:p.board.workers,
        workerCost:p.board.workerCost,gasLevel:p.board.gasLevel,speedLevel:p.board.speedLevel,
        ssLevel:p.board.ssLevel,kills:p.kills,leaks:p.leaks,
        towers:p.board.towers.map(t=>({uid:t.uid,col:t.col,row:t.row,x:t.x,y:t.y,
          name:t.def.name,up:t.def.up,glyph:t.glyph,color:t.color,tier:t.tier,
          upgraded:t.upgraded,dmg:t.dmg,cost:t.def.cost,upCost:t.def.upCost,
          dmgType:t.def.dmgType,armor:t.armor,range:t.range,supply:t.def.supply,
          ability:t.ability?{name:t.ability.name,desc:t.ability.desc}:null}))
      })),
      lanes:Object.fromEntries(Object.entries(this.lanes).map(([id,l])=>[id,{
        team:l.team,side:l.side,units:compactUnits(l.units),
        projectiles:l.projectiles.map(p=>({x:p.x,y:p.y,color:p.color,trail:p.trail})),
        effects:l.effects.map(e=>({type:e.type,x:e.x,y:e.y,r:e.r,text:e.text,color:e.color,time:e.time,vy:e.vy}))
      }])),
      events:this.events.splice(0),
      chat:this.chat.slice(-50)
    };
  }
}
