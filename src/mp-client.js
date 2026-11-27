/* ============================================================
   Multiplayer client adapter.
   Polls the authoritative host and exposes a Game-shaped view so the
   existing HUD, renderer and command layer work unchanged.
   ============================================================ */
import { BUILDERS, ECON, SENDS, getBuilder } from './data.js';

const post=(url,obj)=>fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(obj)})
  .then(r=>r.json().catch(()=>({ok:false})));

export class MPClient {
  constructor(base='',room='PUBLIC'){
    this.base=base;
    this.room=room;
    this.id=null; this.team=null;
    this.snap=null;
    this.view=null;
    this.polling=null;
    this.targeting='closest';
    this.lastEvents=[];
    this.pings=[];
    this.onState=null;
  }

  async join(name,builderId,room=this.room,gameMode='standard'){
    this.room=room;
    const r=await post(this.base+'/mp/join',{name,builder:builderId,room,gameMode});
    if(r.error) throw new Error(r.error);
    this.id=r.id; this.team=r.team; this.room=r.room;
    this.startPolling();
    return r;
  }

  async rejoin(id,name='Commander'){
    const r=await post(this.base+'/mp/rejoin',{player:id,room:this.room,name});
    if(r.ok){ this.id=r.id; this.team=r.team; this.startPolling(); }
    return r;
  }
  chat(text,name='Commander'){ if(!this.id) return; return post(this.base+'/mp/chat',{player:this.id,room:this.room,name,text}); }
  ping(x,y){ if(!this.id) return; return post(this.base+'/mp/ping',{player:this.id,room:this.room,x,y}); }
  setTargeting(mode){ this.targeting=mode; if(!this.id) return; return post(this.base+'/mp/cmd',{player:this.id,room:this.room,type:'target',args:{mode}}); }
  async ready(on){ return post(this.base+'/mp/ready',{player:this.id,room:this.room,ready:on}); }
  async start(){ return post(this.base+'/mp/start',{player:this.id,room:this.room}); }
  async leave(){ if(this.polling) clearInterval(this.polling); this.polling=null; return post(this.base+'/mp/leave',{player:this.id,room:this.room}); }
  send(type,args={}){ if(!this.id) return; return post(this.base+'/mp/cmd',{player:this.id,room:this.room,type,args}); }

  startPolling(){
    if(this.polling) clearInterval(this.polling);
    this.poll();
    this.polling=setInterval(()=>this.poll(),180);
  }

  async poll(){
    try{
      const r=await fetch(this.base+'/mp/state?room='+encodeURIComponent(this.room)+'&player='+encodeURIComponent(this.id||''));
      const snap=await r.json();
      if(!snap||snap.error) return;
      this.snap=snap;
      this.view=this.makeView(snap);
      if(this.onState) this.onState(snap);
    }catch(e){ /* server temporarily unavailable */ }
  }

  player(snap){
    return (snap.players||[]).find(p=>p.id===this.id)||snap.players?.[0];
  }

  makeView(snap){
    const client=this;
    const me=this.player(snap);
    if(!me) return this.view;
    const ownLane=snap.lanes?.[this.id]||Object.values(snap.lanes||{})[0]||{units:[],projectiles:[],effects:[],side:'player',team:'A'};
    const enemyLane=Object.entries(snap.lanes||{}).find(([id,l])=>l.team!==me.team)?.[1]||
      {units:[],projectiles:[],effects:[],side:'enemy',team:'B'};
    const grid=Array.from({length:14},()=>Array.from({length:8},()=>({tower:null})));
    const towers=me.towers.map(t=>{
      t.def={name:t.name,up:t.up,cost:t.cost,upCost:t.upCost,
        up2Name:t.up2Name,up2Cost:t.up2Cost,supply:t.supply,dmg:t.dmg};
      t.level=t.level||0;
      grid[t.row]&&(grid[t.row][t.col]={tower:t});
      return t;
    });
    const board={
      grid, towers,
      cell:(c,r)=>grid[r]?.[c],
      minerals:me.minerals,gas:me.gas,income:me.income,
      workers:me.workers,workerCost:me.workerCost,
      gasLevel:me.gasLevel,speedLevel:me.speedLevel,ssLevel:me.ssLevel,
      supplyUsed:me.supplyUsed,supplyMax:me.supplyMax
    };
    const ss=(info,x)=>({x,y:300,hp:info?.hp||0,maxHp:info?.maxHp||1,hitFlash:0,
      get fraction(){return this.maxHp?this.hp/this.maxHp:0}});
    const builder=getBuilder(me.builderId);
    const view={
      lanes:{
        player:{...ownLane,effects:[...(ownLane.effects||[]),...client.pings],
          ss:ss(snap.ss?.[me.team]||snap.ss?.A,ownLane.side==='player'?70:930)},
        enemy:{...enemyLane,ss:ss(snap.ss?.[me.team==='A'?'B':'A']||snap.ss?.B,enemyLane.side==='player'?70:930)}
      },
      board, towers, builder,
      currentPhase:snap.phase, phase:snap.phase,
      wave:snap.wave, timer:snap.timer, time:snap.time,
      over:snap.over, paused:false, speed:1,
      hoverTile:this.view?.hoverTile||null, selectedTier:this.view?.selectedTier??-1,
      events:snap.events||[], chat:snap.chat||[], log:[],
      stats:{perWave:[],totals:{kills:0,leaks:0,damage:0,sends:0}},
      difficulty:{id:'normal',name:'MULTIPLAYER'},
      opts:{waves:1,builderMode:'select',practice:false},
      kills:me.kills, leaks:me.leaks,
      targeting:client.targeting,
      mutators:[],
      self:{id:me.id,team:me.team,name:me.name},
      players:snap.players, ssOrbs:snap.ssOrbs||{},
      commands:{
        CmdPlaceTower:(c,r,t)=>client.send('place',{col:c,row:r,tier:t}),
        CmdUpgradeTower:t=>client.send('upgrade',{uid:t.uid}),
        CmdSellTower:t=>client.send('sell',{uid:t.uid}),
        CmdBuyWorker:()=>client.send('worker'),
        CmdUpgradeGas:()=>client.send('gas'),
        CmdUpgradeSpeed:()=>client.send('speed'),
        CmdUpgradeSupply:()=>client.send('supply'),
        CmdUpgradeSS:()=>client.send('ss'),
        CmdBuySend:i=>client.send('send',{index:i}),
        CmdStartWave:()=>client.send('start')
      },
      selectTier(i){ view.selectedTier=(view.selectedTier===i?-1:i); }
    };
    ['minerals','gas','income','workers','workerCost','supplyUsed','supplyMax'].forEach(k=>{
      Object.defineProperty(view,k,{get(){return me[k]},configurable:true});
    });
    Object.defineProperty(view,'supplyLeft',{get(){return me.supplyMax-me.supplyUsed},configurable:true});
    return view;
  }
}
