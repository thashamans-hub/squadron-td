/* ============================================================
   Squadron Tower Defense - canvas renderer
   ============================================================ */
import { WAVES, DAMAGE_TYPES, ARMOR_TYPES, SENDS } from './data.js';
import { GRID, Phase } from './engine.js';
import { getCellCenter, screenToGrid, ISO_CONFIG, GRID_MASK } from './iso.js';
import { renderDH, renderDHMini } from './dh.js';

const TAU=Math.PI*2;
const stars=Array.from({length:140},()=>({
  x:Math.random()*1000,y:Math.random()*600,r:Math.random()*1.1+.2,a:Math.random()*0.5+0.15
}));

/* Original screenshots used as the arena backdrop; game entities render on top. */
const arenaImg=typeof Image!=='undefined'?new Image():null;
if(arenaImg) arenaImg.src='assets/arena.jpg';
const combatImg=typeof Image!=='undefined'?new Image():null;
if(combatImg) combatImg.src='assets/combat.jpg';

/* particles + screen shake (visual juice) */
const particles=[];
const lastHp=new WeakMap();
let shake=0, lastFrame=performance.now();
const reduceMotion=(()=>{
  try{ return !!(typeof window!=='undefined'&&window.matchMedia?.('(prefers-reduced-motion: reduce)').matches); }
  catch{ return false; }
})();
export function addShake(v){ if(!reduceMotion) shake=Math.min(12,shake+v); }
function burst(x,y,color,n=6){
  if(reduceMotion) return;
  for(let i=0;i<n;i++){
    const a=Math.random()*Math.PI*2, s=20+Math.random()*90;
    particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:0.3+Math.random()*0.4,
      max:0.7,color,size:1+Math.random()*2.5});
  }
  if(particles.length>600) particles.splice(0,particles.length-600);
}
function updateParticles(){
  const now=performance.now(), dt=Math.min(0.05,(now-lastFrame)/1000); lastFrame=now;
  for(const p of particles){ p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=45*dt; p.life-=dt; }
  for(let i=particles.length-1;i>=0;i--) if(particles[i].life<=0) particles.splice(i,1);
  shake=Math.max(0,shake-dt*22);
}

export function setupCanvas(canvas){
  const dpr=Math.min(window.devicePixelRatio||1,2);
  const rect=canvas.getBoundingClientRect();
  const w=Math.max(1,Math.round(rect.width*dpr));
  const h=Math.max(1,Math.round(rect.height*dpr));
  // Reassigning width/height reallocates the backing store every frame.
  if(canvas.width!==w||canvas.height!==h){ canvas.width=w; canvas.height=h; }
  const ctx=canvas.getContext('2d');
  ctx.setTransform(dpr,0,0,dpr,0,0);
  return {ctx,w:rect.width,h:rect.height,dpr};
}

/* The arena is inset so the build/send panels never cover the Security Systems. */
export function getView(w,h){
  const s=Math.max(0.12,Math.min(w/1000,h/600));
  const ox=(w-1000*s)/2, oy=(h-600*s)/2;
  return {s,ox,oy};
}

export function worldTransform(ctx,w,h){
  const {s,ox,oy}=getView(w,h);
  ctx.setTransform(ctx.__dpr||1,0,0,ctx.__dpr||1,0,0);
  const jitter=shake>0&&!reduceMotion?(Math.random()-0.5)*shake:0;
  ctx.translate(ox+jitter,oy+jitter);
  ctx.scale(s,s);
  return {s,ox,oy};
}

export function render(canvas,game){
  if(game.dhEnabled){ renderDH(canvas,game); return; }
  const {ctx,w,h,dpr}=setupCanvas(canvas);
  ctx.__dpr=dpr;
  const t=worldTransform(ctx,w,h);
  updateParticles();
  drawBackground(ctx,game,t);
  if(!arenaImg||!arenaImg.complete||!arenaImg.naturalWidth) drawFloor(ctx,game);
  drawLane(ctx,game);
  drawBuildTiles(ctx,game);
  drawStructures(ctx,game);
  drawUnits(ctx,game.lanes.player.units,ctx);
  drawProjectiles(ctx,game.lanes.player.projectiles);
  drawEffects(ctx,game.lanes.player.effects);
  drawWorkers(ctx,game);
  drawOverlayText(ctx,game);
}

/* ---------------- background ---------------- */
function drawBackground(ctx,game,t){
  ctx.save();
  const d=ctx.__dpr||1;
  ctx.setTransform(d*t.s,0,0,d*t.s,d*t.ox,d*t.oy);
  if(arenaImg&&arenaImg.complete&&arenaImg.naturalWidth){
    ctx.globalAlpha=game.currentPhase==='CombatPhase'?0.92:0.85;
    ctx.drawImage(arenaImg,0,0,1000,600);
    ctx.globalAlpha=1;
    ctx.fillStyle='#03070b33';ctx.fillRect(0,0,1000,600);
    return;
  }
  const g=ctx.createLinearGradient(0,0,0,600);
  g.addColorStop(0,'#030a10'); g.addColorStop(0.5,'#071a1c'); g.addColorStop(1,'#03080c');
  ctx.fillStyle=g; ctx.fillRect(-100,-100,1200,800);
  for(const s of stars){
    const tw=0.75+0.25*Math.sin(game.time*1.4+s.x);
    ctx.globalAlpha=s.a*tw; ctx.fillStyle='#bfe9ff';
    ctx.fillRect(s.x,s.y,s.r,s.r);
  }
  ctx.globalAlpha=1;
  // nebula
  const ng=ctx.createRadialGradient(780,520,20,780,520,420);
  ng.addColorStop(0,'#0b4a3e55'); ng.addColorStop(1,'#00000000');
  ctx.fillStyle=ng; ctx.fillRect(300,100,700,500);
  ctx.restore();
}

/* ---------------- floor ---------------- */
function drawFloor(ctx,game){
  ctx.save();
  // Dark metal deck filling the arena
  const g=ctx.createLinearGradient(0,60,0,540);
  g.addColorStop(0,'#141b21'); g.addColorStop(0.5,'#1d262e'); g.addColorStop(1,'#0e1419');
  ctx.fillStyle=g; ctx.fillRect(0,60,1000,480);

  // Diamond plates: rotated squares with metallic trim, like the SC2 map floor
  const step=80;
  for(let cy=-40;cy<640;cy+=step){
    for(let cx=-40;cx<1040;cx+=step){
      const x=cx+((Math.round(cy/step)%2)?step/2:0);
      ctx.beginPath();
      ctx.moveTo(x,cy-step/2);ctx.lineTo(x+step/2,cy);ctx.lineTo(x,cy+step/2);ctx.lineTo(x-step/2,cy);
      ctx.closePath();
      const pg=ctx.createLinearGradient(x-step/2,cy-step/2,x+step/2,cy+step/2);
      pg.addColorStop(0,'#2a343d');pg.addColorStop(0.5,'#1a2229');pg.addColorStop(1,'#10161b');
      ctx.fillStyle=pg;ctx.fill();
      ctx.strokeStyle='#46535e';ctx.lineWidth=1.4;ctx.stroke();
      // rivets
      ctx.fillStyle='#64727e';
      for(const [dx,dy] of [[-step/2,0],[step/2,0],[0,-step/2],[0,step/2]]){
        ctx.beginPath();ctx.arc(x+dx,cy+dy,1.6,0,TAU);ctx.fill();
      }
    }
  }

  // Bright blue build grid lines over the deck (original uses square grid overlay)
  ctx.shadowColor='#2f7cff';ctx.shadowBlur=6;
  ctx.strokeStyle='rgba(60,130,255,.85)';ctx.lineWidth=1.4;
  for(let x=-600;x<1600;x+=80){
    ctx.beginPath();ctx.moveTo(x,60);ctx.lineTo(x+540,540);ctx.stroke();
    ctx.beginPath();ctx.moveTo(x,540);ctx.lineTo(x+540,60);ctx.stroke();
  }
  ctx.shadowBlur=0;

  // Left wall with red accent lights
  const wall=ctx.createLinearGradient(0,0,60,0);
  wall.addColorStop(0,'#04080b');wall.addColorStop(1,'#1b232a');
  ctx.fillStyle=wall;ctx.fillRect(0,60,46,480);
  ctx.fillStyle='#ff4d4d';
  for(let y=80;y<540;y+=38){ ctx.globalAlpha=0.5+0.5*Math.sin(game.time*2+y);ctx.fillRect(36,y,6,3); }
  ctx.globalAlpha=1;
  ctx.restore();
}

function drawLane(ctx,game){
  ctx.save();
  const g=ctx.createLinearGradient(0,0,1000,0);
  g.addColorStop(0,'#1fd3a411'); g.addColorStop(0.5,'#ffffff04'); g.addColorStop(1,'#ff525211');
  ctx.fillStyle=g; ctx.fillRect(80,248,840,104);
  ctx.strokeStyle='#3fd9b022'; ctx.setLineDash([12,10]); ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(80,252);ctx.lineTo(920,252);ctx.stroke();
  ctx.beginPath();ctx.moveTo(80,348);ctx.lineTo(920,348);ctx.stroke();
  ctx.setLineDash([]);
  // warp gate
  const pulse=0.6+0.4*Math.sin(game.time*2);
  const wg=ctx.createRadialGradient(890,300,4,890,300,50*pulse);
  wg.addColorStop(0,'#d8b4ffcc');wg.addColorStop(0.35,'#8a4de088');wg.addColorStop(1,'#00000000');
  ctx.fillStyle=wg;ctx.beginPath();ctx.arc(890,300,50*pulse,0,TAU);ctx.fill();
  ctx.strokeStyle='#b07cff';ctx.lineWidth=2;
  for(let i=0;i<3;i++){
    ctx.beginPath();ctx.ellipse(890,300,14+i*8,32+i*10,game.time*(i%2?0.5:-0.4),0,TAU);ctx.stroke();
  }
  ctx.fillStyle='#cbb4ff';ctx.font='10px Share Tech Mono, monospace';ctx.textAlign='center';
  ctx.fillText('WARP POINT',890,205);
  ctx.restore();
}

/* ---------------- build tiles ---------------- */
function drawBuildTiles(ctx,game){
  const show=game.currentPhase===Phase.BUILD;
  const hw=ISO_CONFIG.tileW*0.5, hh=ISO_CONFIG.tileH*0.5;
  for(let c=0;c<GRID.cols;c++) for(let r=0;r<GRID.rows;r++){
    if(GRID_MASK[r][c]!==1) continue;
    const {x,y}=getCellCenter(c,r);
    const t=game.board.cell(c,r).tower;
    const hover=game.hoverTile&&game.hoverTile.col===c&&game.hoverTile.row===r;
    ctx.save();
    if(t){
      drawTower(ctx,t,game,hover);
    } else if(show){
      ctx.globalAlpha=hover?0.95:0.5;
      ctx.fillStyle=hover?'#2f7cff55':'#12335a44';
      ctx.beginPath();ctx.moveTo(x,y-hh);ctx.lineTo(x+hw,y);ctx.lineTo(x,y+hh);ctx.lineTo(x-hw,y);ctx.closePath();ctx.fill();
      ctx.strokeStyle=hover?'#6ab4ff':'#2f6cc0';
      ctx.lineWidth=hover?2:1;
      ctx.stroke();
      ctx.globalAlpha=hover?1:0.5;
      ctx.strokeStyle=hover?'#6ab4ff':'#2f6cc0';
      ctx.beginPath();ctx.moveTo(x-6,y);ctx.lineTo(x+6,y);ctx.moveTo(x,y-6);ctx.lineTo(x,y+6);ctx.stroke();
      ctx.globalAlpha=1;
    }
    ctx.restore();
  }
}

function drawTower(ctx,t,game,hover){
  const pulse=0.7+0.3*Math.sin(game.time*2+t.uid);
  ctx.save();
  const g=ctx.createRadialGradient(t.x,t.y,2,t.x,t.y,24);
  g.addColorStop(0,t.color+'99');g.addColorStop(1,'#00000000');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(t.x,t.y,24,0,TAU);ctx.fill();
  ctx.fillStyle='#0a1518';ctx.beginPath();ctx.arc(t.x,t.y,15,0,TAU);ctx.fill();
  ctx.strokeStyle=t.upgraded?'#e8b44a':t.color;ctx.lineWidth=t.upgraded?2.5:1.5;
  ctx.beginPath();ctx.arc(t.x,t.y,15,0,TAU);ctx.stroke();
  if(t.upgraded){
    ctx.strokeStyle='#e8b44a';ctx.lineWidth=1;ctx.globalAlpha=0.7;
    ctx.beginPath();ctx.arc(t.x,t.y,18+pulse*2,0,TAU);ctx.stroke();ctx.globalAlpha=1;
  }
  ctx.fillStyle=t.color;ctx.font='16px Segoe UI Symbol, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(t.glyph,t.x,t.y+1);
  if(hover&&game.currentPhase===Phase.BUILD){
    ctx.strokeStyle='#fff';ctx.lineWidth=1;ctx.setLineDash([3,3]);
    ctx.strokeRect(t.x-18,t.y-18,36,36);ctx.setLineDash([]);
  }
  ctx.restore();
}

/* ---------------- SS structures ---------------- */
function drawStructures(ctx,game){
  // War Center / refinery: green-glowing SC2-style base with orbiting workers
  const wx=125,wy=455;
  ctx.save();
  const wg=ctx.createRadialGradient(wx,wy,6,wx,wy,70);
  wg.addColorStop(0,'#2bff9a88');wg.addColorStop(1,'#00000000');
  ctx.fillStyle=wg;ctx.beginPath();ctx.arc(wx,wy,70,0,TAU);ctx.fill();
  ctx.translate(wx,wy);
  ctx.fillStyle='#0c1c14';ctx.strokeStyle='#3fd9a0';ctx.lineWidth=2;
  for(let i=0;i<3;i++){
    const a=i/3*TAU+game.time*0.15;
    const px=Math.cos(a)*26,py=Math.sin(a)*18;
    ctx.beginPath();ctx.roundRect(px-13,py-16,26,28,4);ctx.fill();ctx.stroke();
    ctx.fillStyle='#2bff9a';ctx.fillRect(px-5,py-8,10,8);ctx.fillStyle='#0c1c14';
  }
  ctx.restore();
  if((game.workers||0)>0){
    ctx.fillStyle='#8effc0';ctx.font='12px Share Tech Mono';ctx.textAlign='center';
    ctx.fillText('+'+Math.round((game.gasRate||game.workers*0.65)*10),wx,wy-44);
  }
  for(const lane of [game.lanes.player,game.lanes.enemy]){
    const ss=lane.ss;
    const friendly=lane.side==='player';
    const col=friendly?'#3fd9b0':'#ff5b5b';
    if(ss.hitFlash>0.9) addShake(friendly?5:2);
    ctx.save();
    const g=ctx.createRadialGradient(ss.x,ss.y,6,ss.x,ss.y,80);
    g.addColorStop(0,col+(ss.hitFlash>0?'ff':'88'));g.addColorStop(1,'#00000000');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(ss.x,ss.y,80,0,TAU);ctx.fill();
    ctx.translate(ss.x,ss.y);
    ctx.strokeStyle=col;ctx.lineWidth=2;
    for(let i=0;i<3;i++){
      ctx.save();ctx.rotate(game.time*(i%2?0.4:-0.3)+i);
      ctx.beginPath();ctx.arc(0,0,28+i*7,0.2,Math.PI*1.35);ctx.stroke();ctx.restore();
    }
    ctx.fillStyle='#061013';ctx.beginPath();ctx.arc(0,0,22,0,TAU);ctx.fill();
    ctx.strokeStyle=col;ctx.beginPath();ctx.arc(0,0,22,0,TAU);ctx.stroke();
    ctx.fillStyle=col;ctx.font='28px Segoe UI Symbol';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText('◈',0,1);
    // hp bar
    const frac=Math.max(0,ss.hp/ss.maxHp);
    ctx.fillStyle='#000a';ctx.fillRect(-34,-44,68,7);
    ctx.fillStyle=col;ctx.fillRect(-34,-44,68*frac,7);
    ctx.strokeStyle='#ffffff44';ctx.lineWidth=1;ctx.strokeRect(-34,-44,68,7);
    ctx.restore();
  }
}

/* ---------------- units ---------------- */
function drawUnits(ctx,units){
  for(const u of units){
    // Bookkeeping lives in the renderer so rendering never mutates game state.
    const prevHp=lastHp.get(u) ?? u.hp;
    if(u.hp<prevHp-0.5){
      burst(u.x,u.y,u.color,u.boss?14:5);
      if(u.boss) addShake(4);
    }
    lastHp.set(u,u.hp);
    const drawX=u.x,drawY=u.y;
    const R=u.boss?22:u.kind==='send'?14:12;
    ctx.save();
    ctx.translate(drawX,drawY);
    // shadow
    ctx.fillStyle='#0008';ctx.beginPath();ctx.ellipse(2,8,R*0.9,R*0.45,0,0,TAU);ctx.fill();
    // shield bubble (original shows large golden bubbles over shielded armies)
    if((u.shield||0)>0||u.maxShield>0){
      const sg=ctx.createRadialGradient(0,0,2,0,0,R*2.2);
      sg.addColorStop(0,'rgba(255,220,90,.10)');sg.addColorStop(1,'rgba(255,200,60,.22)');
      ctx.fillStyle=sg;ctx.beginPath();ctx.arc(0,0,R*2.2,0,TAU);ctx.fill();
      ctx.strokeStyle='rgba(255,225,120,.55)';ctx.lineWidth=1.5;
      ctx.beginPath();ctx.arc(0,0,R*1.9,0,TAU);ctx.stroke();
    }
    // glow
    const g=ctx.createRadialGradient(0,0,1,0,0,R*2);
    g.addColorStop(0,u.color+'88');g.addColorStop(1,'#00000000');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,R*2,0,TAU);ctx.fill();
    // body
    ctx.rotate(u.facing||0);
    ctx.fillStyle=u.hitFlash>0?'#ffffff':u.color;
    ctx.strokeStyle='#0008';ctx.lineWidth=1.5;
    if(u.role==='attacker'){
      ctx.beginPath();
      for(let i=0;i<5;i++){
        const a=i/5*TAU-Math.PI/2;
        const rr=R*(i%2?0.8:1);
        ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);
      }
      ctx.closePath();ctx.fill();ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(R,0);ctx.lineTo(-R*0.7,R*0.75);ctx.lineTo(-R*0.35,0);ctx.lineTo(-R*0.7,-R*0.75);
      ctx.closePath();ctx.fill();ctx.stroke();
    }
    ctx.rotate(-(u.facing||0));
    ctx.fillStyle='#fff';ctx.font=Math.round(R*1.1)+'px Segoe UI Symbol';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.globalAlpha=0.9;ctx.fillText(u.glyph,0,1);ctx.globalAlpha=1;
    if(u.dead){ ctx.globalAlpha=Math.max(0,u.deathTimer||0); }
    ctx.globalAlpha=1;
    // bars
    const bw=u.boss?50:28;
    ctx.fillStyle='#000b';ctx.fillRect(-bw/2,-R-12,bw,4);
    ctx.fillStyle=u.role==='attacker'?'#ff5b5b':'#3fd9b0';
    const seg=8,gap=1,sw=(bw-gap*(seg-1))/seg,fill=Math.max(0,u.hp/u.maxHp);
    for(let i=0;i<seg;i++){
      const f=Math.min(1,Math.max(0,fill*seg-i));
      if(f>0) ctx.fillRect(-bw/2+i*(sw+gap),-R-12,sw*f,4);
    }
    if(u.maxShield>0){
      ctx.fillStyle='#5aa9ff';ctx.fillRect(-bw/2,-R-8,bw*Math.max(0,u.shield/u.maxShield),2);
    }
    if(u.dead) ctx.globalAlpha=1;
    // status dots
    const hasBuff=t=>typeof u.buff==='function'?u.buff(t)>0:(u.buffs||[]).includes(t);
    if(hasBuff('slow')){ ctx.fillStyle='#7dd3fc';ctx.beginPath();ctx.arc(0,-R-18,2,0,TAU);ctx.fill(); }
    if(hasBuff('dot')){ ctx.fillStyle='#b07cff';ctx.beginPath();ctx.arc(5,-R-18,2,0,TAU);ctx.fill(); }
    ctx.restore();
  }
}

function drawProjectiles(ctx,ps){
  for(const p of ps){
    ctx.save();
    if(p.trail.length>1){
      ctx.strokeStyle=p.color+'66';ctx.lineWidth=2;ctx.beginPath();
      p.trail.forEach((pt,i)=>i?ctx.lineTo(pt[0],pt[1]):ctx.moveTo(pt[0],pt[1]));ctx.stroke();
    }
    ctx.fillStyle=p.color;ctx.shadowColor=p.color;ctx.shadowBlur=8;
    ctx.beginPath();ctx.arc(p.x,p.y,4,0,TAU);ctx.fill();
    ctx.restore();
  }
}

function drawEffects(ctx,effects){
  for(const e of effects){
    ctx.save();
    if(e.type==='ring'){
      ctx.strokeStyle=e.color;ctx.globalAlpha=Math.max(0,e.time*2.5);ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(e.x,e.y,Math.max(1,e.r*(2.4-e.time*3)),0,TAU);ctx.stroke();
    } else if(e.type==='text'){
      ctx.globalAlpha=Math.min(1,e.time*2);ctx.fillStyle=e.color;
      ctx.font='bold 13px Share Tech Mono, monospace';ctx.textAlign='center';
      ctx.fillText(e.text,e.x,e.y+(0.75-e.time)*(-e.vy));
    } else if(e.type==='pulse'){
      ctx.globalAlpha=e.time;ctx.fillStyle=e.color;
      ctx.beginPath();ctx.arc(e.x,e.y,e.r,0,TAU);ctx.fill();
    }
    ctx.restore();
  }
  for(const p of particles){
    ctx.save();
    ctx.globalAlpha=Math.max(0,p.life/p.max);
    ctx.fillStyle=p.color; ctx.shadowColor=p.color; ctx.shadowBlur=6;
    ctx.beginPath();ctx.arc(p.x,p.y,p.size,0,TAU);ctx.fill();
    ctx.restore();
  }
}

function drawWorkers(ctx,game){
  if(game.currentPhase!==Phase.BUILD) return;
  const n=Math.min(game.workers,12);
  for(let i=0;i<n;i++){
    const a=i/12*TAU+game.time*0.25;
    const x=95+Math.cos(a)*30,y=300+Math.sin(a)*26;
    ctx.save();ctx.fillStyle='#25c47c';ctx.shadowColor='#25c47c';ctx.shadowBlur=6;
    ctx.beginPath();ctx.arc(x,y,4,0,TAU);ctx.fill();ctx.restore();
  }
  if(n>0){
    ctx.strokeStyle='#25c47c55';ctx.lineWidth=1;ctx.setLineDash([4,6]);
    for(let i=0;i<Math.min(n,5);i++){
      ctx.beginPath();ctx.moveTo(95,300);ctx.lineTo(190+i*20,180+(i%3)*80);ctx.stroke();
    }
    ctx.setLineDash([]);
  }
}

function drawOverlayText(ctx,game){
  ctx.save();
  ctx.setTransform(ctx.__dpr,0,0,ctx.__dpr,0,0);
  ctx.font='10px Share Tech Mono, monospace';ctx.fillStyle='#3fd9b055';
  ctx.textAlign='left';ctx.fillText('SECTOR 7 - DEFENSE GRID',12,window.innerHeight-14);
  ctx.textAlign='right';ctx.fillText('SQUADRON TD v13.6 | TRIBUTE BUILD',window.innerWidth-12,window.innerHeight-14);
  ctx.restore();
}

/* ---------------- enemy lane minimap ---------------- */
export function renderEnemy(canvas,game){
  if(game.dhEnabled){ renderDHMini(canvas,game); return; }
  const {ctx,w,h,dpr}=setupCanvas(canvas);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,w,h);
  const bg=ctx.createLinearGradient(0,0,w,0);
  bg.addColorStop(0,'#081619');bg.addColorStop(1,'#1a0e10');
  ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  ctx.strokeStyle='#1d4040';ctx.lineWidth=1;
  for(let x=0;x<w;x+=18){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}
  const sy=h/2;
  // SS markers
  ctx.fillStyle='#ff5b5b';ctx.fillRect(w-6,sy-8,5,16);
  ctx.fillStyle='#3fd9b0';ctx.fillRect(1,sy-8,5,16);
  const sx=x=>x/1000*w, yy=y=>(y-150)/300*h;
  for(const u of game.lanes.enemy.units){
    const alive=typeof u.alive==='function'?u.alive():(!u.dead&&u.hp>0);
    if(!alive) continue;
    ctx.fillStyle=u.role==='attacker'?'#ff8a5b':(u.owner==='player'?'#3fd9b0':'#ff5b5b');
    ctx.beginPath();ctx.arc(sx(u.x),yy(u.y),u.boss?4:2,0,TAU);ctx.fill();
  }
  const frac=Math.max(0,game.lanes.enemy.ss.hp/game.lanes.enemy.ss.maxHp);
  ctx.fillStyle='#000a';ctx.fillRect(0,h-4,w,4);
  ctx.fillStyle='#ff5b5b';ctx.fillRect(0,h-4,w*frac,4);
}
