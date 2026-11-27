/* ============================================================
   4v4 DOUBLE-H ARENA — supplied original implementation,
   reconstructed verbatim with the chat-broken template literals fixed.
   ============================================================ */

const TOWERS = [
  { id:'spectre', name:'Spectre', icon:'◇', cost:25, supply:1, dmgMin:5, dmgMax:7, speed:0.9, range:130, dmgType:'Magic', armor:'Light', hp:190, upName:'Wraith', upCost:45, upDmgMin:15, upDmgMax:19, color:'#38bdf8' },
  { id:'wanderer', name:'Wanderer', icon:'✕', cost:50, supply:1, dmgMin:18, dmgMax:22, speed:1.0, range:60, dmgType:'Normal', armor:'Medium', hp:410, upName:'Soul of Heroes', upCost:90, upDmgMin:44, upDmgMax:52, color:'#94a3b8' },
  { id:'phantom', name:'Phantom', icon:'⚔', cost:125, supply:1, dmgMin:33, dmgMax:35, speed:1.15, range:150, dmgType:'Spell', armor:'Light', hp:480, upName:'Hell Raiser', upCost:165, upDmgMin:74, upDmgMax:82, color:'#c084fc' },
  { id:'outcast', name:'Outcast', icon:'❖', cost:200, supply:2, dmgMin:93, dmgMax:102, speed:1.25, range:65, dmgType:'Normal', armor:'Armored', hp:1220, upName:'Forsaken', upCost:230, upDmgMin:195, upDmgMax:220, color:'#f59e0b' },
  { id:'apparition', name:'Apparition', icon:'☖', cost:250, supply:2, dmgMin:112, dmgMax:132, speed:0.95, range:175, dmgType:'Piercing', armor:'Medium', hp:850, upName:'Revenant', upCost:270, upDmgMin:245, upDmgMax:280, color:'#22d3ee' },
  { id:'dark_priest', name:'Dark Priest', icon:'☾', cost:325, supply:3, dmgMin:110, dmgMax:124, speed:1.05, range:145, dmgType:'Magic', armor:'Massive', hp:1550, upName:'Archon Priest', upCost:350, upDmgMin:230, upDmgMax:260, color:'#e879f9' }
];
const SENDS = [
  { id:'zergling', name:'Zergling', icon:'❮', gas:10, income:3.2, hp:95, dmg:9, speed:55, armor:'Light' },
  { id:'marine', name:'Marine', icon:'▭', gas:15, income:2.3, hp:135, dmg:13, speed:45, armor:'Light' },
  { id:'goliath', name:'Goliath', icon:'▤', gas:30, income:2.5, hp:290, dmg:24, speed:40, armor:'Armored' },
  { id:'zealot', name:'Zealot', icon:'✚', gas:35, income:2.5, hp:350, dmg:28, speed:48, armor:'Medium' },
  { id:'immortal', name:'Immortal', icon:'◈', gas:60, income:1.8, hp:640, dmg:46, speed:38, armor:'Armored' },
  { id:'banshee', name:'Banshee', icon:'✈', gas:70, income:2.0, hp:500, dmg:56, speed:50, armor:'Light' },
  { id:'colossus', name:'Colossus', icon:'⌛', gas:95, income:1.12, hp:980, dmg:78, speed:35, armor:'Massive' },
  { id:'ultralisk', name:'Ultralisk', icon:'♛', gas:120, income:1.15, hp:1450, dmg:95, speed:42, armor:'Massive' },
  { id:'thunderbird', name:'Thunderbird', icon:'▲', gas:150, income:1.18, hp:1700, dmg:120, speed:46, armor:'Armored' }
];
const WAVES = [
  { num:1, name:'Zergling', count:10, hp:75, dr:5, dmg:8, dmgType:'Piercing', armor:'Light', counter:'Piercing' },
  { num:2, name:'Infested', count:12, hp:110, dr:5, dmg:11, dmgType:'Normal', armor:'Light', counter:'Spell' },
  { num:3, name:'Roach', count:10, hp:185, dr:10, dmg:15, dmgType:'Magic', armor:'Armored', counter:'Magic' },
  { num:4, name:'Reaper', count:12, hp:240, dr:15, dmg:20, dmgType:'Magic', armor:'Armored', counter:'Magic' },
  { num:5, name:'Warden Boss', count:2, hp:1350, dr:20, dmg:55, dmgType:'Siege', armor:'Massive', counter:'Magic' }
];
const DMG_MATRIX = {
  Normal:{ Light:1.0, Medium:1.0, Armored:0.8, Massive:1.0 },
  Piercing:{ Light:1.3, Medium:0.9, Armored:0.7, Massive:0.85 },
  Magic:{ Light:0.8, Medium:1.1, Armored:1.3, Massive:1.0 },
  Spell:{ Light:1.15, Medium:1.15, Armored:0.9, Massive:0.9 },
  Siege:{ Light:0.75, Medium:0.9, Armored:1.35, Massive:1.2 }
};

/* WORLD COORDINATES 2600x1500 — DOUBLE H (4 WEST vs 4 EAST) */
const WORLD = { w:2600, h:1500, tile:34, cols:6, rows:8 };
const WEST_SS = { x:650, y:750, hp:3000, maxHp:3000, color:'#10b981', label:'WEST SECURITY SYSTEM' };
const EAST_SS = { x:1950, y:750, hp:3000, maxHp:3000, color:'#ef4444', label:'EAST SECURITY SYSTEM' };
const PLAYERS = [
  { id:'P1', name:'YOU (P1)', team:'WEST', isHuman:true, color:'#00f0ff', gridX:250, gridY:220, spawnY:140, exitY:540, bridgeTurnX:650, ss:WEST_SS, towers:[], enemies:[] },
  { id:'P2', name:'ALLY 2', team:'WEST', isHuman:false, color:'#3b82f6', gridX:846, gridY:220, spawnY:140, exitY:540, bridgeTurnX:650, ss:WEST_SS, towers:[], enemies:[] },
  { id:'P3', name:'ALLY 3', team:'WEST', isHuman:false, color:'#10b981', gridX:250, gridY:1008, spawnY:1360, exitY:960, bridgeTurnX:650, ss:WEST_SS, towers:[], enemies:[] },
  { id:'P4', name:'ALLY 4', team:'WEST', isHuman:false, color:'#eab308', gridX:846, gridY:1008, spawnY:1360, exitY:960, bridgeTurnX:650, ss:WEST_SS, towers:[], enemies:[] },
  { id:'E1', name:'ENEMY 1', team:'EAST', isHuman:false, color:'#ef4444', gridX:1550, gridY:220, spawnY:140, exitY:540, bridgeTurnX:1950, ss:EAST_SS, towers:[], enemies:[] },
  { id:'E2', name:'ENEMY 2', team:'EAST', isHuman:false, color:'#f97316', gridX:2146, gridY:220, spawnY:140, exitY:540, bridgeTurnX:1950, ss:EAST_SS, towers:[], enemies:[] },
  { id:'E3', name:'ENEMY 3', team:'EAST', isHuman:false, color:'#d946ef', gridX:1550, gridY:1008, spawnY:1360, exitY:960, bridgeTurnX:1950, ss:EAST_SS, towers:[], enemies:[] },
  { id:'E4', name:'ENEMY 4', team:'EAST', isHuman:false, color:'#ec4899', gridX:2146, gridY:1008, spawnY:1360, exitY:960, bridgeTurnX:1950, ss:EAST_SS, towers:[], enemies:[] }
];
const state = {
  waveIndex:0, phase:'BUILD', timer:22.0, speed:1, targetMode:'CLOSEST',
  minerals:300, gas:0, income:0, supplyUsed:0, supplyMax:10,
  workers:0, gasFlowLvl:0, workerSpeedLvl:0, ssRegen:1,
  selectedTowerDef:null, selectedPlacedTower:null, hoverCell:null,
  camX:352, camY:360, isDragging:false, dragStartX:0, dragStartY:0,
  projectiles:[], floatingTexts:[]
};
const canvas=document.getElementById('gameCanvas');
const ctx=canvas.getContext('2d');
const miniCanvas=document.getElementById('miniCanvas');
const mctx=miniCanvas.getContext('2d');
const el=id=>document.getElementById(id);

function resizeCanvas(){
  canvas.width=canvas.parentElement.clientWidth;
  canvas.height=canvas.parentElement.clientHeight;
  miniCanvas.width=miniCanvas.parentElement.clientWidth || 220;
  miniCanvas.height=miniCanvas.parentElement.clientHeight || 108;
}
window.addEventListener('resize',resizeCanvas);
resizeCanvas();

function clampCamera(){
  state.camX=Math.max(-100,Math.min(WORLD.w-canvas.width+100,state.camX));
  state.camY=Math.max(-100,Math.min(WORLD.h-canvas.height+100,state.camY));
}
function centerOnPlayer1(){
  const p1=PLAYERS[0];
  state.camX=(p1.gridX+(WORLD.cols*WORLD.tile)/2)-canvas.width/2;
  state.camY=(p1.gridY+(WORLD.rows*WORLD.tile)/2)-canvas.height/2+30;
  clampCamera();
}
centerOnPlayer1();

/* ---------- CAMERA, MINIMAP, PLACEMENT ---------- */
canvas.addEventListener('mousedown',e=>{
  if(e.button===1||e.button===2||!state.selectedTowerDef){
    state.isDragging=true;
    state.dragStartX=e.clientX+state.camX;
    state.dragStartY=e.clientY+state.camY;
  }
});
window.addEventListener('mousemove',e=>{
  if(state.isDragging){
    state.camX=state.dragStartX-e.clientX;
    state.camY=state.dragStartY-e.clientY;
    clampCamera();
  }
  const r=canvas.getBoundingClientRect();
  const wx=(e.clientX-r.left)+state.camX, wy=(e.clientY-r.top)+state.camY;
  const p1=PLAYERS[0];
  const col=Math.floor((wx-p1.gridX)/WORLD.tile);
  const row=Math.floor((wy-p1.gridY)/WORLD.tile);
  state.hoverCell=(col>=0&&col<WORLD.cols&&row>=0&&row<WORLD.rows)?{col,row}:null;
});
window.addEventListener('mouseup',()=>{state.isDragging=false});
canvas.addEventListener('click',e=>{
  const r=canvas.getBoundingClientRect();
  const wx=(e.clientX-r.left)+state.camX, wy=(e.clientY-r.top)+state.camY;
  const p1=PLAYERS[0];
  const col=Math.floor((wx-p1.gridX)/WORLD.tile);
  const row=Math.floor((wy-p1.gridY)/WORLD.tile);
  if(col<0||col>=WORLD.cols||row<0||row>=WORLD.rows){
    state.selectedPlacedTower=null; updateDock(); return;
  }
  const existing=p1.towers.find(t=>t.col===col&&t.row===row);
  if(existing){
    state.selectedTowerDef=null; state.selectedPlacedTower=existing;
    renderCards(); updateDock(); return;
  }
  if(state.phase==='BUILD'&&state.selectedTowerDef){
    const def=state.selectedTowerDef;
    if(state.minerals>=def.cost&&state.supplyUsed+def.supply<=state.supplyMax){
      state.minerals-=def.cost; state.supplyUsed+=def.supply;
      const cx=p1.gridX+(col+.5)*WORLD.tile, cy=p1.gridY+(row+.5)*WORLD.tile;
      p1.towers.push({def,col,row,upgraded:false,x:cx,y:cy,homeX:cx,homeY:cy,hp:def.hp,maxHp:def.hp,cooldown:0});
      spawnText(cx,cy-12,'-'+def.cost+'m','#f5a623');
      updateUI();
    }
  }
});
canvas.addEventListener('contextmenu',e=>{
  e.preventDefault();
  if(state.phase!=='BUILD'||!state.hoverCell) return;
  const p1=PLAYERS[0];
  const idx=p1.towers.findIndex(t=>t.col===state.hoverCell.col&&t.row===state.hoverCell.row);
  if(idx!==-1){
    const t=p1.towers[idx];
    const ref=Math.floor((t.def.cost+(t.upgraded?t.def.upCost:0))*.75);
    state.minerals+=ref; state.supplyUsed-=t.def.supply;
    p1.towers.splice(idx,1);
    if(state.selectedPlacedTower===t) state.selectedPlacedTower=null;
    spawnText(t.x,t.y-10,'+'+ref+'m','#10b981');
    updateDock(); updateUI();
  }
});
miniCanvas.addEventListener('click',e=>{
  const r=miniCanvas.getBoundingClientRect();
  const nx=(e.clientX-r.left)/miniCanvas.width, ny=(e.clientY-r.top)/miniCanvas.height;
  state.camX=nx*WORLD.w-canvas.width/2;
  state.camY=ny*WORLD.h-canvas.height/2;
  clampCamera();
});

/* ---------- UI ---------- */
function renderCards(){
  const tList=el('towerList'), dGrid=el('dockQuickGrid');
  tList.innerHTML=''; dGrid.innerHTML='';
  TOWERS.forEach((t,idx)=>{
    const isSel=state.selectedTowerDef?.id===t.id;
    const div=document.createElement('div');
    div.className='u-card'+(isSel?' sel':'')+(state.minerals<t.cost?' dis':'');
    div.innerHTML=`<span class="hk">${idx+1}</span><div class="u-ico" style="color:${t.color}">${t.icon}</div><div><div><span class="u-name">${t.name}</span> <span class="u-stat">${t.dmgMin}-${t.dmgMax}</span></div><span class="u-type">${t.dmgType}</span></div><div class="u-cost">${t.cost}m</div>`;
    div.onclick=()=>{state.selectedPlacedTower=null;state.selectedTowerDef=isSel?null:t;updateDock();renderCards()};
    tList.appendChild(div);
    const slot=document.createElement('div');
    slot.className='dock-slot'+(isSel?' sel':'');
    slot.innerHTML=`<div style="color:${t.color};font-size:13px">${t.icon}</div><div class="mono" style="color:var(--gold);font-size:9px">${t.cost}m</div>`;
    slot.onclick=()=>{state.selectedPlacedTower=null;state.selectedTowerDef=isSel?null:t;updateDock();renderCards()};
    dGrid.appendChild(slot);
  });
  const sList=el('sendList'); sList.innerHTML='';
  SENDS.forEach(s=>{
    const div=document.createElement('div');
    div.className='u-card'+(state.gas<s.gas?' dis':'');
    div.innerHTML=`<div class="u-ico">${s.icon}</div><div><span class="u-name">${s.name}</span> <span class="u-stat" style="color:#a855f7">+${s.income} inc</span></div><div class="u-cost">${s.gas}g</div>`;
    div.onclick=()=>{
      if(state.gas<s.gas) return;
      state.gas-=s.gas; state.income+=s.income;
      const east=PLAYERS.filter(p=>p.team==='EAST');
      const target=east[Math.floor(Math.random()*east.length)];
      spawnCreepForPlayer(target,s.hp,s.dmg,s.speed,s.armor,0.1,true);
      spawnText(PLAYERS[0].gridX+100,PLAYERS[0].gridY,'SENT '+s.name.toUpperCase()+' -> '+target.name,'#a855f7');
      updateUI();
    };
    sList.appendChild(div);
  });
}
function updateDock(){
  const port=el('dockPortrait'), title=el('dockTitle'), act=el('dockActions');
  if(state.selectedPlacedTower){
    const t=state.selectedPlacedTower;
    const name=t.upgraded?t.def.upName:t.def.name;
    const sellVal=Math.floor((t.def.cost+(t.upgraded?t.def.upCost:0))*.75);
    port.textContent=t.def.icon; port.style.color=t.def.color;
    title.textContent=name.toUpperCase()+' — HP: '+Math.floor(t.hp)+'/'+t.maxHp;
    act.innerHTML=(!t.upgraded?`<button class="pill" style="width:100%;justify-content:center" onclick="upgradeTower()">UPGRADE (${t.def.upCost}m)</button>`:'')+
      `<button class="pill" style="width:100%;justify-content:center;border-color:var(--red);color:var(--red)" onclick="sellTower()">SELL (+${sellVal}m)</button>`;
  }else{
    port.textContent='◈'; port.style.color='var(--cyan)';
    title.textContent='WAR CENTER — P1 (YOUR LANE)';
    act.textContent='Click a tower (1-6) and place it in your lane (Top-Left of West H). Click minimap to view all 8 players.';
  }
}
window.upgradeTower=()=>{
  const t=state.selectedPlacedTower;
  if(!t||t.upgraded||state.phase!=='BUILD'||state.minerals<t.def.upCost) return;
  state.minerals-=t.def.upCost; t.upgraded=true;
  t.maxHp=Math.floor(t.def.hp*1.9); t.hp=t.maxHp;
  updateDock(); updateUI();
};
window.sellTower=()=>{
  const t=state.selectedPlacedTower, p1=PLAYERS[0];
  if(!t||state.phase!=='BUILD') return;
  const idx=p1.towers.indexOf(t);
  if(idx!==-1){
    state.minerals+=Math.floor((t.def.cost+(t.upgraded?t.def.upCost:0))*.75);
    state.supplyUsed-=t.def.supply;
    p1.towers.splice(idx,1); state.selectedPlacedTower=null;
    updateDock(); updateUI();
  }
};
function updateUI(){
  const w=WAVES[state.waveIndex%WAVES.length];
  el('uiWaveNum').textContent=w.num;
  el('uiWaveName').textContent=w.name;
  el('uiPhaseLabel').textContent=state.phase==='BUILD'?'BUILD PHASE':'COMBAT PHASE';
  const totalAlive=PLAYERS.reduce((a,p)=>a+p.enemies.length,0);
  el('uiTimer').textContent=state.phase==='BUILD'?Math.ceil(state.timer):totalAlive;
  el('uiMinerals').textContent=Math.floor(state.minerals);
  el('uiGas').textContent=Math.floor(state.gas);
  el('uiIncome').textContent=state.income.toFixed(1).replace('.0','');
  el('uiSupply').textContent=state.supplyUsed+'/'+state.supplyMax;
  const wCost=20+state.workers*5;
  const gSec=state.workers*.65*(1+state.gasFlowLvl*.30)*(1+state.workerSpeedLvl*.20);
  el('uiWorkerCost').textContent=wCost+'m';
  el('uiWorkerSub').textContent=state.workers+' workers '+gSec.toFixed(1)+' gas/sec next +5m';
  el('uiFlowCost').textContent=(45+state.gasFlowLvl*25)+'m';
  el('uiFlowSub').textContent='level '+state.gasFlowLvl+' +30% per level';
  el('uiSpeedCost').textContent=(60+state.workerSpeedLvl*30)+'m';
  el('uiSpeedSub').textContent='level '+state.workerSpeedLvl+' +20% per level';
  el('uiSupplyCost').textContent=Math.floor(70+((state.supplyMax-10)/3)*25)+'m';
  el('uiSupplySub').textContent=state.supplyUsed+'/'+state.supplyMax+' used';
  el('uiPlayerHPText').textContent=Math.max(0,Math.floor(WEST_SS.hp))+'/'+WEST_SS.maxHp;
  el('uiPlayerHPBar').style.width=(Math.max(0,(WEST_SS.hp/WEST_SS.maxHp)*100))+'%';
  el('uiEnemyHPText').textContent=Math.max(0,Math.floor(EAST_SS.hp))+'/'+EAST_SS.maxHp;
  el('uiEnemyHPBar').style.width=(Math.max(0,(EAST_SS.hp/EAST_SS.maxHp)*100))+'%';
  el('uiWaveDmgType').textContent=w.dmgType+' damage';
  el('uiWaveArmor').textContent=w.armor+' armor';
  el('uiWaveCount').textContent=w.count+' creeps';
  el('uiWaveCreepHP').textContent=w.hp+' HP each';
  el('uiWaveDR').textContent='DR '+w.dr+'%';
  el('teamRoster').innerHTML=PLAYERS.map(p=>
    '<div style="display:flex;justify-content:space-between"><span style="color:'+p.color+';font-weight:700">'+p.name+'</span><span class="mono" style="color:#94a3b8">'+p.towers.length+' towers | '+p.enemies.length+' creeps</span></div>'
  ).join('');
  renderCards();
}

/* ---------- AI ---------- */
function runAIBuilders(){
  PLAYERS.forEach(p=>{
    if(p.isHuman) return;
    const addCount=state.waveIndex===0?3:1;
    for(let k=0;k<addCount;k++){
      if(p.towers.length>=24) break;
      const col=Math.floor(Math.random()*WORLD.cols);
      const row=Math.floor(Math.random()*WORLD.rows);
      if(p.towers.some(t=>t.col===col&&t.row===row)) continue;
      const def=TOWERS[Math.min(TOWERS.length-1,Math.floor(Math.random()*(state.waveIndex+2)))];
      const cx=p.gridX+(col+.5)*WORLD.tile, cy=p.gridY+(row+.5)*WORLD.tile;
      p.towers.push({def,col,row,upgraded:state.waveIndex>2&&Math.random()>.5,x:cx,y:cy,homeX:cx,homeY:cy,hp:def.hp,maxHp:def.hp,cooldown:0});
    }
  });
}
function spawnCreepForPlayer(player,hp,dmg,speed,armor,dr,isMerc=false,idxOffset=0){
  const laneX=player.gridX+((idxOffset%WORLD.cols)+.5)*WORLD.tile;
  const dirY=player.spawnY<player.ss.y?-1:1;
  const sy=player.spawnY+dirY*Math.floor(idxOffset/WORLD.cols)*26;
  player.enemies.push({x:laneX,y:sy,hp,maxHp:hp,dmg,speed,armor,dr,bounty:6,isMerc,leakedToBridge:false,cooldown:0});
}
function startCombat(){
  if(state.phase==='COMBAT') return;
  state.phase='COMBAT'; state.selectedTowerDef=null; updateDock();
  const w=WAVES[state.waveIndex%WAVES.length];
  PLAYERS.forEach(p=>{
    for(let i=0;i<w.count;i++) spawnCreepForPlayer(p,w.hp,w.dmg,42,w.armor,w.dr/100,false,i);
  });
}
el('btnTopStart').onclick=startCombat;
el('btnCenterCam').onclick=centerOnPlayer1;
el('btnWorker').onclick=()=>{const c=20+state.workers*5;if(state.minerals>=c&&state.workers<24){state.minerals-=c;state.workers++;updateUI()}};
el('btnGasFlow').onclick=()=>{const c=45+state.gasFlowLvl*25;if(state.minerals>=c){state.minerals-=c;state.gasFlowLvl++;updateUI()}};
el('btnWorkerSpeed').onclick=()=>{const c=60+state.workerSpeedLvl*30;if(state.minerals>=c){state.minerals-=c;state.workerSpeedLvl++;updateUI()}};
el('btnSupply').onclick=()=>{const c=70+((state.supplyMax-10)/3)*25;if(state.minerals>=c){state.minerals-=c;state.supplyMax+=3;updateUI()}};
el('btnSSUpgrade').onclick=()=>{if(state.gas>=120){state.gas-=120;WEST_SS.maxHp+=600;WEST_SS.hp+=600;state.income+=4;updateUI()}};
el('btnSSReg').onclick=()=>{if(state.gas>=30){state.gas-=30;state.ssRegen+=4;updateUI()}};
el('btnSSBlue').onclick=()=>{if(state.gas>=90){state.gas-=90;WEST_SS.hp=Math.min(WEST_SS.maxHp,WEST_SS.hp+400);updateUI()}};
el('btnSSGreen').onclick=()=>{if(state.gas>=80){state.gas-=80;WEST_SS.hp=Math.min(WEST_SS.maxHp,WEST_SS.hp+250);updateUI()}};
window.addEventListener('keydown',e=>{
  const k=e.key.toLowerCase();
  if(k>='1'&&k<='6'){state.selectedTowerDef=TOWERS[parseInt(k)-1];state.selectedPlacedTower=null;updateDock();renderCards()}
  if(k==='w') el('btnWorker').click();
  if(k==='g') el('btnGasFlow').click();
  if(k==='s') el('btnWorkerSpeed').click();
  if(k==='a') el('btnSupply').click();
  if(k==='arrowleft'){state.camX-=60;clampCamera()}
  if(k==='arrowright'){state.camX+=60;clampCamera()}
  if(k==='arrowup'){state.camY-=60;clampCamera()}
  if(k==='arrowdown'){state.camY+=60;clampCamera()}
});

/* ---------- SIMULATION ---------- */
function spawnText(x,y,text,color){state.floatingTexts.push({x,y,text,color,life:1.1})}
function updateSim(dt){
  const sdt=dt*state.speed;
  const gSec=state.workers*.65*(1+state.gasFlowLvl*.30)*(1+state.workerSpeedLvl*.20);
  state.gas+=gSec*sdt;
  WEST_SS.hp=Math.min(WEST_SS.maxHp,WEST_SS.hp+state.ssRegen*sdt);
  if(state.phase==='BUILD'){
    state.timer-=sdt;
    if(state.timer<=0) startCombat();
  }else{
    let anyEnemiesLeft=false;
    PLAYERS.forEach(p=>{
      if(p.enemies.length>0) anyEnemiesLeft=true;
      for(let i=p.enemies.length-1;i>=0;i--){
        const e=p.enemies[i];
        e.cooldown=Math.max(0,e.cooldown-sdt);
        const passedGrid=(p.spawnY<p.ss.y)?(e.y>p.exitY):(e.y<p.exitY);
        if(passedGrid){
          const ang=Math.atan2(p.ss.y-e.y,p.ss.x-e.x);
          e.x+=Math.cos(ang)*(e.speed*1.35)*sdt;
          e.y+=Math.sin(ang)*(e.speed*1.35)*sdt;
          if(Math.hypot(e.x-p.ss.x,e.y-p.ss.y)<34){
            p.ss.hp=Math.max(0,p.ss.hp-e.hp*.5);
            spawnText(p.ss.x,p.ss.y-25,'-'+Math.floor(e.hp*.5)+' SS','#ef4444');
            p.enemies.splice(i,1);
          }
          continue;
        }
        let nearT=null,minD=Infinity;
        p.towers.forEach(t=>{
          if(t.hp<=0) return;
          const d=Math.hypot(t.x-e.x,t.y-e.y);
          if(d<minD){minD=d;nearT=t}
        });
        if(nearT&&minD<30){
          if(e.cooldown<=0){nearT.hp-=e.dmg;e.cooldown=1.0}
        }else{
          const targetY=(p.spawnY<p.ss.y)?p.exitY+20:p.exitY-20;
          const tx=nearT&&minD<130?nearT.x:e.x;
          const ty=nearT&&minD<130?nearT.y:targetY;
          const ang=Math.atan2(ty-e.y,tx-e.x);
          e.x+=Math.cos(ang)*e.speed*sdt;
          e.y+=Math.sin(ang)*e.speed*sdt;
        }
      }
      p.towers.forEach(t=>{
        if(t.hp<=0||p.enemies.length===0) return;
        t.cooldown=Math.max(0,t.cooldown-sdt);
        const target=p.enemies.reduce((b,c)=>Math.hypot(c.x-t.x,c.y-t.y)<Math.hypot(b.x-t.x,b.y-t.y)?c:b);
        const dist=Math.hypot(target.x-t.x,target.y-t.y);
        if(dist>t.def.range){
          const ang=Math.atan2(target.y-t.y,target.x-t.x);
          t.x+=Math.cos(ang)*40*sdt; t.y+=Math.sin(ang)*40*sdt;
        }else if(t.cooldown<=0){
          const minD=t.upgraded?t.def.upDmgMin:t.def.dmgMin;
          const maxD=t.upgraded?t.def.upDmgMax:t.def.dmgMax;
          const raw=minD+Math.random()*(maxD-minD);
          const mult=DMG_MATRIX[t.def.dmgType][target.armor]||1;
          target.hp-=raw*mult*(1-target.dr);
          t.cooldown=1/t.def.speed;
          state.projectiles.push({x1:t.x,y1:t.y,x2:target.x,y2:target.y,color:t.def.color,life:.12});
          if(target.hp<=0){
            const idx=p.enemies.indexOf(target);
            if(idx!==-1){
              if(p.isHuman){state.minerals+=target.bounty;spawnText(target.x,target.y-8,'+'+target.bounty+'m','#f5a623')}
              p.enemies.splice(idx,1);
            }
          }
        }
      });
    });
    if(!anyEnemiesLeft){
      state.phase='BUILD'; state.timer=22.0;
      const w=WAVES[state.waveIndex%WAVES.length];
      const payout=Math.floor(state.income)+w.num*14;
      state.minerals+=payout;
      spawnText(PLAYERS[0].gridX+100,PLAYERS[0].gridY+120,'WAVE CLEARED! +'+payout+'m','#10b981');
      PLAYERS.forEach(p=>p.towers.forEach(t=>{t.x=t.homeX;t.y=t.homeY;t.hp=t.maxHp}));
      state.waveIndex++;
      runAIBuilders(); updateUI();
    }
  }
  for(let i=state.projectiles.length-1;i>=0;i--){state.projectiles[i].life-=dt;if(state.projectiles[i].life<=0)state.projectiles.splice(i,1)}
  for(let i=state.floatingTexts.length-1;i>=0;i--){state.floatingTexts[i].y-=22*dt;state.floatingTexts[i].life-=dt;if(state.floatingTexts[i].life<=0)state.floatingTexts.splice(i,1)}
}

/* ---------- RENDER ---------- */
function drawTeamHPlatform(leftLegX,rightLegX,centerX,strokeCol,fillCol){
  ctx.save(); ctx.fillStyle=fillCol; ctx.strokeStyle=strokeCol; ctx.lineWidth=2;
  ctx.fillRect(leftLegX-115,130,230,1240); ctx.strokeRect(leftLegX-115,130,230,1240);
  ctx.fillRect(rightLegX-115,130,230,1240); ctx.strokeRect(rightLegX-115,130,230,1240);
  ctx.fillRect(leftLegX-115,670,(rightLegX-leftLegX)+230,160); ctx.strokeRect(leftLegX-115,670,(rightLegX-leftLegX)+230,160);
  ctx.restore();
}
function drawDoubleHMinimap(){
  const mw=miniCanvas.width,mh=miniCanvas.height,sx=mw/WORLD.w,sy=mh/WORLD.h;
  mctx.clearRect(0,0,mw,mh);
  mctx.fillStyle='rgba(0,240,255,.14)';
  mctx.fillRect(237*sx,130*sy,230*sx,1240*sy);
  mctx.fillRect(833*sx,130*sy,230*sx,1240*sy);
  mctx.fillRect(237*sx,670*sy,826*sx,160*sy);
  mctx.fillStyle='rgba(239,68,68,.14)';
  mctx.fillRect(1537*sx,130*sy,230*sx,1240*sy);
  mctx.fillRect(2133*sx,130*sy,230*sx,1240*sy);
  mctx.fillRect(1537*sx,670*sy,826*sx,160*sy);
  [WEST_SS,EAST_SS].forEach(ss=>{mctx.fillStyle=ss.color;mctx.beginPath();mctx.arc(ss.x*sx,ss.y*sy,4.5,0,Math.PI*2);mctx.fill()});
  PLAYERS.forEach(p=>{
    mctx.fillStyle=p.color;
    p.towers.forEach(t=>mctx.fillRect(t.x*sx-1.5,t.y*sy-1.5,3,3));
    mctx.fillStyle='#fff';
    p.enemies.forEach(e=>mctx.fillRect(e.x*sx-1,e.y*sy-1,2,2));
  });
  mctx.strokeStyle='#fff'; mctx.lineWidth=1;
  mctx.strokeRect(state.camX*sx,state.camY*sy,canvas.width*sx,canvas.height*sy);
}
function drawWorld(time){
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='#04070a'; ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.save(); ctx.translate(-state.camX,-state.camY);
  drawTeamHPlatform(352,948,650,'rgba(0,240,255,.16)','#0a1319');
  drawTeamHPlatform(1652,2248,1950,'rgba(239,68,68,.16)','#120b10');
  ctx.fillStyle='#080e13'; ctx.fillRect(650,710,1300,80);
  ctx.strokeStyle='rgba(148,163,184,.15)'; ctx.strokeRect(650,710,1300,80);
  PLAYERS.forEach(p=>{
    const gw=WORLD.cols*WORLD.tile, gh=WORLD.rows*WORLD.tile;
    ctx.fillStyle='rgba(10,18,24,.9)'; ctx.fillRect(p.gridX-8,p.gridY-8,gw+16,gh+16);
    ctx.strokeStyle=p.color; ctx.lineWidth=p.isHuman?2:1; ctx.strokeRect(p.gridX-8,p.gridY-8,gw+16,gh+16);
    ctx.fillStyle=p.color; ctx.font='800 12px "JetBrains Mono"'; ctx.textAlign='left';
    ctx.fillText(p.name+' ('+p.team+')',p.gridX,p.gridY-14);
    for(let r=0;r<WORLD.rows;r++) for(let c=0;c<WORLD.cols;c++){
      const tx=p.gridX+c*WORLD.tile, ty=p.gridY+r*WORLD.tile;
      const isHov=p.isHuman&&state.hoverCell&&state.hoverCell.col===c&&state.hoverCell.row===r;
      ctx.strokeStyle=isHov?'#00f0ff':'rgba(0,240,255,.15)'; ctx.lineWidth=1;
      ctx.strokeRect(tx,ty,WORLD.tile,WORLD.tile);
      if(isHov&&state.phase==='BUILD'&&state.selectedTowerDef){ctx.fillStyle='rgba(0,240,255,.22)';ctx.fillRect(tx,ty,WORLD.tile,WORLD.tile)}
    }
    ctx.save();
    ctx.beginPath(); ctx.ellipse(p.gridX+gw/2,p.spawnY,55,14,0,0,Math.PI*2);
    ctx.fillStyle='rgba(168,85,247,.22)'; ctx.fill(); ctx.strokeStyle='#c084fc'; ctx.stroke(); ctx.restore();
  });
  [WEST_SS,EAST_SS].forEach(ss=>{
    const pulse=Math.sin(time*3)*4;
    ctx.save(); ctx.shadowBlur=25; ctx.shadowColor=ss.color;
    ctx.fillStyle='#091116'; ctx.strokeStyle=ss.color; ctx.lineWidth=3;
    ctx.beginPath(); ctx.arc(ss.x,ss.y,44+pulse*.3,0,Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.fillStyle=ss.color; ctx.beginPath(); ctx.arc(ss.x,ss.y,16,0,Math.PI*2); ctx.fill();
    ctx.font='800 11px "JetBrains Mono"'; ctx.textAlign='center'; ctx.fillText(ss.label,ss.x,ss.y-54);
    ctx.fillStyle='#fff'; ctx.fillText(Math.floor(ss.hp)+' / '+ss.maxHp+' HP',ss.x,ss.y+62);
    ctx.restore();
  });
  PLAYERS.forEach(p=>{
    p.towers.forEach(t=>{
      if(t.hp<=0) return;
      const isSel=state.selectedPlacedTower===t;
      if(isSel){ctx.strokeStyle='rgba(0,240,255,.35)';ctx.setLineDash([]);ctx.beginPath();ctx.arc(t.x,t.y,t.def.range,0,Math.PI*2);ctx.stroke()}
      ctx.save(); ctx.fillStyle='#0d1820'; ctx.strokeStyle=isSel?'#00f0ff':t.def.color; ctx.lineWidth=t.upgraded?2.5:1.5;
      ctx.beginPath(); ctx.arc(t.x,t.y,t.upgraded?12:9,0,Math.PI*2); ctx.fill(); ctx.stroke();
      ctx.fillStyle=t.def.color; ctx.font='bold 11px sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillText(t.def.icon,t.x,t.y); ctx.restore();
    });
    p.enemies.forEach(e=>{
      ctx.fillStyle=e.isMerc?'#c084fc':'#f43f5e';
      ctx.beginPath(); ctx.arc(e.x,e.y,e.isMerc?8:6,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='#ef4444'; ctx.fillRect(e.x-8,e.y-11,16*Math.max(0,e.hp/e.maxHp),2.5);
    });
  });
  state.projectiles.forEach(pr=>{ctx.strokeStyle=pr.color;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(pr.x1,pr.y1);ctx.lineTo(pr.x2,pr.y2);ctx.stroke()});
  state.floatingTexts.forEach(ft=>{ctx.fillStyle=ft.color;ctx.font='bold 11px "JetBrains Mono"';ctx.textAlign='center';ctx.fillText(ft.text,ft.x,ft.y)});
  ctx.restore();
  drawDoubleHMinimap();
}

/* ---------- MODALS & TOP CONTROLS ---------- */
const MODES=['CLOSEST','LOWEST HP','HIGHEST HP'];
el('btnTargetMode').onclick=()=>{
  state.targetMode=MODES[(MODES.indexOf(state.targetMode)+1)%MODES.length];
  el('uiTargetMode').textContent=state.targetMode;
};
const SPEEDS=[1,2,4];
el('btnSpeed').onclick=()=>{
  state.speed=SPEEDS[(SPEEDS.indexOf(state.speed)+1)%SPEEDS.length];
  el('btnSpeed').textContent=state.speed+'x';
};
function openModal(title,html){
  el('modalTitle').textContent=title; el('modalBody').innerHTML=html;
  el('modalBackdrop').classList.add('open');
}
el('btnCloseModal').onclick=()=>el('modalBackdrop').classList.remove('open');
el('btnTowerCalc').onclick=()=>{
  const w=WAVES[state.waveIndex%WAVES.length];
  const rows=TOWERS.map(t=>{
    const mult=DMG_MATRIX[t.dmgType][w.armor];
    const dps=(((t.dmgMin+t.dmgMax)/2)*t.speed*mult).toFixed(1);
    return '<tr><td><strong>'+t.name+'</strong></td><td>'+t.dmgType+'</td><td class="mono">'+Math.round(mult*100)+'%</td><td class="mono" style="color:var(--cyan)">'+dps+' DPS</td></tr>';
  }).join('');
  openModal('TOWER CALC VS WAVE '+w.num+' ('+w.armor.toUpperCase()+')',
    '<table><thead><tr><th>Tower</th><th>Type</th><th>Vs '+w.armor+'</th><th>Effective DPS</th></tr></thead><tbody>'+rows+'</tbody></table>');
};
el('btnCoach').onclick=()=>openModal('4v4 DOUBLE-H STRATEGY',
  '<p style="font-size:13px;line-height:1.6;color:#cbd5e1"><strong>Map Layout:</strong> Your team (West H) has 4 players (You + 3 AI allies). Any creeps that leak past any of your 4 lanes march down the H-crossbar into your shared <strong>West Security System</strong>.<br><br>Click anywhere on the <strong>Double-H Minimap</strong> in the bottom-left corner to check on your teammates or inspect the 4 East Team opponents!</p>');
el('btnHelp').onclick=()=>openModal('SQUADRON TD 4v4 GUIDE',
  '<p style="font-size:13px;line-height:1.6;color:#cbd5e1">1. Place towers [1-6] in your lane (P1, top-left of West H).<br>2. Click <strong>▶ START WAVE</strong> in the top bar to launch the wave across all 8 lanes.<br>3. Drag the map or click the <strong>Double-H Minimap</strong> to view all 8 players in real time.</p>');
el('btnLight').onclick=()=>openModal('INFO','<p style="font-size:13px;line-height:1.6;color:#cbd5e1">Squadron Tower Defense v13.6 tribute — 8-player Double-H arena. Defend the West Security System with 3 AI allies against 4 East opponents.</p>');

runAIBuilders();
updateUI();
let last=performance.now();
function loop(now){
  const dt=Math.min(.1,(now-last)/1000); last=now;
  updateSim(dt); updateUI(); drawWorld(now/1000);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
