/* ============================================================
   4v4 Double-H space arena rendered in our isometric 2.5D style.
   Keeps the original diamond-tile look, War Center dock and units;
   replaces the single lane with two mirrored H-shaped team platforms.
   ============================================================ */
import { ISO_CONFIG, getCellCenter } from './iso.js';

export const DH = {
  world:{w:2600,h:1500},
  cam:{x:0,y:0},
  tile:{w:54,h:31},
  players:[
    {id:'P1',name:'YOU (P1)',team:'WEST',color:'#00f0ff',gx:250,gy:220,spawnY:140,exitY:540,human:true},
    {id:'P2',name:'ALLY 2',team:'WEST',color:'#3b82f6',gx:846,gy:220,spawnY:140,exitY:540},
    {id:'P3',name:'ALLY 3',team:'WEST',color:'#10b981',gx:250,gy:1008,spawnY:1360,exitY:960},
    {id:'P4',name:'ALLY 4',team:'WEST',color:'#eab308',gx:846,gy:1008,spawnY:1360,exitY:960},
    {id:'E1',name:'ENEMY 1',team:'EAST',color:'#ef4444',gx:1550,gy:220,spawnY:140,exitY:540},
    {id:'E2',name:'ENEMY 2',team:'EAST',color:'#f97316',gx:2146,gy:220,spawnY:140,exitY:540},
    {id:'E3',name:'ENEMY 3',team:'EAST',color:'#d946ef',gx:1550,gy:1008,spawnY:1360,exitY:960},
    {id:'E4',name:'ENEMY 4',team:'EAST',color:'#ec4899',gx:2146,gy:1008,spawnY:1360,exitY:960}
  ],
  ss:{
    WEST:{x:650,y:750,color:'#10b981',label:'WEST TEAM SS'},
    EAST:{x:1950,y:750,color:'#ef4444',label:'EAST TEAM SS'}
  }
};

DH.target={x:0,y:0};

export function dhClamp(){
  DH.cam.x=Math.max(-80,Math.min(DH.world.w-canvasW()+80,DH.cam.x));
  DH.cam.y=Math.max(-80,Math.min(DH.world.h-canvasH()+80,DH.cam.y));
}
let _cw=1000,_ch=600;
function canvasW(){return _cw}
function canvasH(){return _ch}
export function dhFocusPlayer(){
  const p=DH.players[0];
  const canvas=typeof document!=='undefined'?document.getElementById('game'):null;
  const w=canvas?.clientWidth||_cw, h=canvas?.clientHeight||_ch;
  DH.cam.x=p.gx+(ISO_CONFIG.cols*DH.tile.w)/2-w/2;
  DH.cam.y=p.gy+(ISO_CONFIG.rows*DH.tile.h)/2-h/2;
  DH.target={x:DH.cam.x,y:DH.cam.y};
  dhClamp();
}
export function dhPanTo(wx,wy){ DH.target={x:wx-_cw/2,y:wy-_ch/2}; dhClamp(); }
export function dhPanBy(dx,dy){ DH.cam.x+=dx; DH.cam.y+=dy; DH.target={x:DH.cam.x,y:DH.cam.y}; dhClamp(); }

/* Convert screen coords (relative to canvas) to a build cell on P1's platform. */
export function dhScreenToCell(sx,sy){
  const p=DH.players[0];
  const wx=sx+DH.cam.x, wy=sy+DH.cam.y;
  const gw=ISO_CONFIG.cols*DH.tile.w, gh=ISO_CONFIG.rows*DH.tile.h;
  const dx=wx-(p.gx+gw/2), dy=wy-(p.gy+gh/2);
  const hw=DH.tile.w/2, hh=DH.tile.h/2;
  const relC=(dx/hw+dy/hh)*0.5, relR=(dy/hh-dx/hw)*0.5;
  const col=Math.floor(relC+ISO_CONFIG.cols/2), row=Math.floor(relR+ISO_CONFIG.rows/2);
  if(col>=0&&col<ISO_CONFIG.cols&&row>=0&&row<ISO_CONFIG.rows) return {col,row};
  return null;
}

/* Screen position of the centre of a cell on a given player's platform. */
export function dhCellScreen(p,col,row){
  const relC=col+0.5-ISO_CONFIG.cols/2, relR=row+0.5-ISO_CONFIG.rows/2;
  const gw=ISO_CONFIG.cols*DH.tile.w, gh=ISO_CONFIG.rows*DH.tile.h;
  return {
    x:p.gx+gw/2+(relC-relR)*(DH.tile.w/2)-DH.cam.x,
    y:p.gy+gh/2+(relC+relR)*(DH.tile.h/2)-DH.cam.y
  };
}

function diamond(ctx,x,y,hw,hh,fill,stroke,lw=1){
  ctx.beginPath();ctx.moveTo(x,y-hh);ctx.lineTo(x+hw,y);ctx.lineTo(x,y+hh);ctx.lineTo(x-hw,y);ctx.closePath();
  if(fill){ctx.fillStyle=fill;ctx.fill()}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke()}
}

function drawPlatform(ctx,p,game,time){
  const gw=ISO_CONFIG.cols*DH.tile.w, gh=ISO_CONFIG.rows*DH.tile.h;
  const hw=(ISO_CONFIG.cols+ISO_CONFIG.rows)/2*DH.tile.w/2;
  const hh=(ISO_CONFIG.cols+ISO_CONFIG.rows)/2*DH.tile.h/2;
  const cx=p.gx+gw/2, cy=p.gy+gh/2;
  ctx.save();
  // raised platform silhouette
  ctx.fillStyle=p.team==='WEST'?'rgba(10,22,28,.94)':'rgba(28,12,16,.94)';
  ctx.strokeStyle=p.color;ctx.lineWidth=p.human?2:1;
  ctx.beginPath();
  ctx.moveTo(cx-hw,cy);ctx.lineTo(cx,cy-hh);ctx.lineTo(cx+hw,cy);ctx.lineTo(cx,cy+hh);ctx.closePath();
  ctx.fill();ctx.stroke();
  ctx.fillStyle=p.color;ctx.font='800 12px "JetBrains Mono"';ctx.textAlign='left';
  ctx.fillText(p.name+' ('+p.team+')',cx,cy-hh-10);
  // empty diamond tiles until towers occupy them
  for(let r=0;r<ISO_CONFIG.rows;r++) for(let c=0;c<ISO_CONFIG.cols;c++){
    const s=dhCellScreen(p,c,r);
    const hover=p.human&&game.hoverTile&&game.hoverTile.col===c&&game.hoverTile.row===r;
    diamond(ctx,s.x,s.y,DH.tile.w/2,DH.tile.h/2,
      hover?'rgba(0,240,255,.25)':'rgba(16,34,44,.55)',
      hover?'#00f0ff':'rgba(0,240,255,.18)',hover?2:1);
  }
  // warp portal at outer end
  const portalY=p.spawnY;
  ctx.beginPath();ctx.ellipse(cx,portalY,48,12,0,0,Math.PI*2);
  ctx.fillStyle='rgba(168,85,247,.25)';ctx.fill();ctx.strokeStyle='#c084fc';ctx.stroke();
  ctx.restore();
}

function drawTeamH(ctx,west,time){
  const left=west?352:1652,right=west?948:2248;
  const stroke=west?'rgba(0,240,255,.16)':'rgba(239,68,68,.16)';
  const fill=west?'#0a1319':'#120b10';
  ctx.save();ctx.fillStyle=fill;ctx.strokeStyle=stroke;ctx.lineWidth=2;
  for(const x of [left,right]){ctx.fillRect(x-115,130,230,1240);ctx.strokeRect(x-115,130,230,1240)}
  ctx.fillRect(left-115,670,(right-left)+230,160);ctx.strokeRect(left-115,670,(right-left)+230,160);
  ctx.restore();
}

function drawSS(ctx,ss,game,time){
  const hp=ss.team==='WEST'?(game.lanes.player.ss.hp/game.lanes.player.ss.maxHp):(game.lanes.enemy.ss.hp/game.lanes.enemy.ss.maxHp);
  const pulse=Math.sin(time*3)*4;
  ctx.save();ctx.shadowBlur=25;ctx.shadowColor=ss.color;
  ctx.fillStyle='#091116';ctx.strokeStyle=ss.color;ctx.lineWidth=3;
  ctx.beginPath();ctx.arc(ss.x,ss.y,44+pulse*.3,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.fillStyle=ss.color;ctx.beginPath();ctx.arc(ss.x,ss.y,16,0,Math.PI*2);ctx.fill();
  ctx.font='800 11px "JetBrains Mono"';ctx.textAlign='center';
  ctx.fillText(ss.label,ss.x,ss.y-54);
  ctx.fillStyle='#fff';ctx.fillText(Math.round(hp*100)+'% '+Math.round(hp*game.lanes.player.ss.maxHp)+' HP',ss.x,ss.y+62);
  ctx.restore();
}

function laneFor(u,game){
  // Map engine units onto the eight visual lanes by owner / side.
  if(u.owner==='player') return DH.players[0];
  const idx=(u.uid||0)%8;
  return DH.players[1+idx];
}

export function renderDH(canvas,game){
  const dpr=Math.min(window.devicePixelRatio||1,2);
  const rect=canvas.getBoundingClientRect();
  _cw=rect.width;_ch=rect.height;
  if(!DH._framed){ DH._framed=true; dhFocusPlayer(); }
  if(DH.target){
    DH.cam.x+=(DH.target.x-DH.cam.x)*0.16;
    DH.cam.y+=(DH.target.y-DH.cam.y)*0.16;
    if(Math.abs(DH.target.x-DH.cam.x)<0.5&&Math.abs(DH.target.y-DH.cam.y)<0.5) DH.cam={...DH.target};
    dhClamp();
  }
  if(canvas.width!==Math.round(_cw*dpr)||canvas.height!==Math.round(_ch*dpr)){
    canvas.width=Math.round(_cw*dpr);canvas.height=Math.round(_ch*dpr);
  }
  const ctx=canvas.getContext('2d');
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,_cw,_ch);
  ctx.fillStyle='#04070a';ctx.fillRect(0,0,_cw,_ch);
  // starfield
  ctx.fillStyle='rgba(190,230,255,.25)';
  for(let i=0;i<90;i++){
    const x=(i*397)%DH.world.w,y=(i*613)%DH.world.h;
    ctx.fillRect(x-DH.cam.x,y-DH.cam.y,1,1);
  }
  ctx.save();ctx.translate(-DH.cam.x,-DH.cam.y);
  const t=game.time||0;
  drawTeamH(ctx,true,t);drawTeamH(ctx,false,t);
  // central space bridge
  ctx.fillStyle='#080e13';ctx.fillRect(650,710,1300,80);
  ctx.strokeStyle='rgba(148,163,184,.15)';ctx.strokeRect(650,710,1300,80);
  DH.players.forEach(p=>drawPlatform(ctx,p,game,t));
  drawSS(ctx,DH.ss.WEST,game,t);drawSS(ctx,DH.ss.EAST,game,t);

  // Towers: player towers on P1 platform; AI towers generated deterministically elsewhere
  const allUnits=[...(game.lanes.player?.units||[]),...(game.lanes.enemy?.units||[])];
  DH.players.forEach(p=>{
    const towers=p.human?(game.towers||[]):AI_TOWERS[p.id];
    towers.forEach(tw=>{
      const c=p.human?tw.col:(tw.col%ISO_CONFIG.cols),r=p.human?tw.row:(tw.row%ISO_CONFIG.rows);
      const s=dhCellScreen(p,c,r);
      const color=tw.color||p.color;
      diamond(ctx,s.x,s.y,13,9,'#0d1820',color,tw.upgraded?2.5:1.5);
      ctx.fillStyle=color;ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(tw.glyph||'◇',s.x,s.y);
    });
  });

  // Units: walk from the lane's outer spawn toward its exit, then toward team SS
  allUnits.forEach(u=>{
    const p=laneFor(u,game);
    const prog=u.role==='attacker'?((1000-(u.x||500))/1000):((u.x||500)/1000);
    const sx=p.gx+ISO_CONFIG.cols*DH.tile.w/2;
    const sy=p.spawnY+(p.exitY-p.spawnY)*Math.min(1,Math.max(0,prog));
    ctx.fillStyle=u.color||(u.role==='attacker'?'#f43f5e':'#3fd9b0');
    ctx.beginPath();ctx.arc(sx,sy,u.boss?9:6,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#ef4444';ctx.fillRect(sx-8,sy-11,16*Math.max(0,(u.hp||1)/(u.maxHp||1)),2.5);
  });
  // leak trails toward the West Security System
  ctx.save();
  ctx.setLineDash([4,4]);ctx.lineWidth=1.5;ctx.strokeStyle='rgba(239,68,68,.55)';
  allUnits.filter(u=>u.role==='attacker').forEach(u=>{
    const p=laneFor(u,game);
    const prog=(1000-(u.x||500))/1000;
    if(prog<.75) return;
    const x=p.gx+ISO_CONFIG.cols*DH.tile.w/2, y=p.exitY;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(DH.ss.WEST.x,DH.ss.WEST.y);ctx.stroke();
  });
  ctx.restore();
  // floating combat text
  (game.lanes.player.effects||[]).forEach(e=>{
    if(e.type==='text'){
      const p=DH.players[0];
      const x=p.gx+ISO_CONFIG.cols*DH.tile.w/2-DH.cam.x;
      const y=p.gy+ISO_CONFIG.rows*DH.tile.h/2-DH.cam.y-20-(0.75-(e.time||0))*20;
      ctx.fillStyle=e.color||'#fff';ctx.font='bold 12px "JetBrains Mono"';ctx.textAlign='center';
      ctx.fillText(e.text,x,y);
    }
  });
  (game.lanes.player.effects||[]).forEach(e=>{
    if(e.type==='ring'){ctx.strokeStyle=e.color;ctx.globalAlpha=Math.max(0,e.time);ctx.beginPath();ctx.arc(DH.ss.WEST.x,DH.ss.WEST.y,e.r*2,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1}
  });
  ctx.restore();
}

/* Deterministic AI tower layout so all eight lanes look inhabited. */
const AI_TOWERS={};
DH.players.filter(p=>!p.human).forEach((p,i)=>{
  AI_TOWERS[p.id]=Array.from({length:4+i%3},(_,k)=>({
    col:(k*2+i)%ISO_CONFIG.cols,row:(k*3+i)%ISO_CONFIG.rows,
    color:p.color,glyph:['◇','✕','⚔','❖','☖','☾'][k%6],upgraded:k%3===0
  }));
});

/* Hover/click hit-testing for the arena tooltip. */
export function dhHitTest(sx,sy,game){
  const towers=game.towers||[];
  for(const p of DH.players){
    const list=p.human?towers:(AI_TOWERS[p.id]||[]);
    for(const tw of list){
      const c=p.human?tw.col:(tw.col%ISO_CONFIG.cols), r=p.human?tw.row:(tw.row%ISO_CONFIG.rows);
      const s=dhCellScreen(p,c,r);
      if(Math.hypot(s.x-sx,s.y-sy)<14){
        return {kind:'tower',x:s.x,y:s.y,
          name:tw.name||tw.def?.name||'Tower',hp:Math.round(tw.hp||0),maxHp:tw.maxHp||tw.hp||0,
          dmg:tw.dmg||tw.def?.dmg||null,armor:tw.armor||tw.def?.armor||'—',
          type:tw.dmgType||tw.def?.dmgType||'—',upgraded:!!tw.upgraded};
      }
    }
  }
  const units=[...(game.lanes?.player?.units||[]),...(game.lanes?.enemy?.units||[])];
  for(const u of units){
    const p=laneFor(u,game);
    const prog=u.role==='attacker'?((1000-(u.x||500))/1000):((u.x||500)/1000);
    const x=p.gx+ISO_CONFIG.cols*DH.tile.w/2-DH.cam.x;
    const y=p.spawnY+(p.exitY-p.spawnY)*Math.min(1,Math.max(0,prog))-DH.cam.y;
    if(Math.hypot(x-sx,y-sy)<12){
      return {kind:'unit',x,y,name:u.name||(u.role==='attacker'?'Creep':'Fighter'),
        hp:Math.round(u.hp||0),maxHp:u.maxHp||0,dmg:u.dmg||null,armor:u.armor||'—',
        type:u.dmgType||'—',boss:!!u.boss};
    }
  }
  return null;
}

export function renderDHMini(canvas,game){
  const dpr=Math.min(window.devicePixelRatio||1,2);
  const rect=canvas.getBoundingClientRect();
  if(canvas.width!==Math.round(rect.width*dpr)||canvas.height!==Math.round(rect.height*dpr)){
    canvas.width=Math.round(rect.width*dpr);canvas.height=Math.round(rect.height*dpr);
  }
  const ctx=canvas.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);
  const w=rect.width,h=rect.height,sx=w/DH.world.w,sy=h/DH.world.h;
  ctx.clearRect(0,0,w,h);ctx.fillStyle='#030608';ctx.fillRect(0,0,w,h);
  ctx.fillStyle='rgba(0,240,255,.14)';
  [352,948].forEach(x=>ctx.fillRect((x-115)*sx,130*sy,230*sx,1240*sy));
  ctx.fillRect(237*sx,670*sy,826*sx,160*sy);
  ctx.fillStyle='rgba(239,68,68,.14)';
  [1652,2248].forEach(x=>ctx.fillRect((x-115)*sx,130*sy,230*sx,1240*sy));
  ctx.fillRect(1537*sx,670*sy,826*sx,160*sy);
  // Fog of War: enemy half is silhouettes only, no tower/unit intel
  ctx.fillStyle='rgba(3,6,9,.72)';
  ctx.fillRect(1500*sx,120*sy,1100*sx,1280*sy);
  ctx.fillStyle='rgba(239,68,68,.5)';ctx.font='700 9px "JetBrains Mono"';ctx.textAlign='center';
  ctx.fillText('FOG OF WAR',2050*sx,760*sy);
  [DH.ss.WEST,DH.ss.EAST].forEach(ss=>{ctx.fillStyle=ss.color;ctx.beginPath();ctx.arc(ss.x*sx,ss.y*sy,4,0,Math.PI*2);ctx.fill()});
  DH.players.forEach(p=>{
    if(p.team==='EAST') return; // hidden under fog
    ctx.fillStyle=p.color;
    const list=p.human?(game.towers||[]):AI_TOWERS[p.id];
    const gw=ISO_CONFIG.cols*DH.tile.w,gh=ISO_CONFIG.rows*DH.tile.h;
    list.forEach(t=>{
      const relC=t.col+.5-ISO_CONFIG.cols/2,relR=t.row+.5-ISO_CONFIG.rows/2;
      const wx=p.gx+gw/2+(relC-relR)*(DH.tile.w/2);
      const wy=p.gy+gh/2+(relC+relR)*(DH.tile.h/2);
      ctx.fillRect(wx*sx-1,wy*sy-1,2,2);
    });
  });
  ctx.strokeStyle='#fff';ctx.lineWidth=1;
  ctx.strokeRect(DH.cam.x*sx,DH.cam.y*sy,_cw*sx,_ch*sy);
}
