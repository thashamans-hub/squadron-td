/* ============================================================
   Static site + authoritative multiplayer host (zero dependencies)
   Run locally: npm start
   Deploy: see DEPLOY.md (Render / Railway / Fly.io / Docker)
   ============================================================ */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MPGame } from './src/mp-game.js';

const root=path.dirname(fileURLToPath(import.meta.url));
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.ico':'image/x-icon'};
const port=Number(process.env.PORT||3000);
const host=process.env.HOST||'0.0.0.0';

/* ---------------- rooms ---------------- */
const rooms=new Map();
const DEFAULT='PUBLIC';
function roomOf(id){
  if(!rooms.has(id)) rooms.set(id,new MPGame());
  return rooms.get(id);
}
function cleanRooms(){
  const now=Date.now();
  for(const [id,g] of rooms){
    if(g.humanCount===0){
      if(!g.emptySince) g.emptySince=now;
      // Empty lobbies expire sooner; finished rooms get a longer grace period.
      const ttl=g.phase==='Lobby'?5*60*1000:10*60*1000;
      if(now-g.emptySince>ttl) rooms.delete(id);
    } else g.emptySince=0;
  }
  // Keep a hard ceiling so arbitrary room codes cannot exhaust memory.
  while(rooms.size>200){
    const oldest=Array.from(rooms.entries()).sort((a,b)=>(a[1].emptySince||0)-(b[1].emptySince||0))[0];
    if(!oldest) break;
    rooms.delete(oldest[0]);
  }
}

/* 20 Hz authoritative simulation for every active room.
   A single bad room must never take down the host. */
setInterval(()=>{
  try{
    cleanRooms();
    for(const g of rooms.values()){
      if(g.phase==='Lobby'||g.over) continue;
      try{ g.tick(0.05); }
      catch(err){ console.error('Room tick failed:',err?.message||err); g.over=true; }
    }
  }catch(err){ console.error('Host tick failed:',err?.message||err); }
},50);

function json(res,obj,code=200){
  const body=JSON.stringify(obj);
  res.writeHead(code,{'Content-Type':'application/json','Access-Control-Allow-Origin':'*',
    'Cache-Control':'no-store'});
  res.end(body);
}

function body(req){
  return new Promise(resolve=>{
    let data='';
    req.on('data',c=>{ data+=c; if(data.length>1e6) req.destroy(); });
    req.on('end',()=>{ try{ resolve(data?JSON.parse(data):{}); }catch{ resolve({}); } });
  });
}

const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://x');
  const p=url.pathname;

  if(req.method==='OPTIONS'){
    res.writeHead(204,{'Access-Control-Allow-Origin':'*',
      'Access-Control-Allow-Methods':'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers':'Content-Type'});
    res.end(); return;
  }

  if(p==='/health'){ json(res,{ok:true,uptime:process.uptime(),rooms:rooms.size}); return; }

  if(p.startsWith('/mp/')){
    if(req.method==='GET'){
      if(p==='/mp/rooms'){
        json(res,{rooms:Array.from(rooms.entries()).map(([id,g])=>({
          id,players:g.players.length,humans:g.humanCount,phase:g.phase,wave:g.wave,
          full:g.players.length>=8
        }))});
        return;
      }
      if(p==='/mp/state'){
        const room=(url.searchParams.get('room')||DEFAULT).toUpperCase();
        const g=roomOf(room), pid=url.searchParams.get('player');
        if(pid){ const pl=g.players.find(x=>x.id===pid); if(pl&&!pl.bot) pl.lastSeen=Date.now(); }
        json(res,g.snapshot(pid));
        return;
      }
      if(p==='/mp/info'){
        const room=(url.searchParams.get('room')||DEFAULT).toUpperCase();
        const g=roomOf(room);
        json(res,{room,players:g.players.map(x=>({id:x.id,name:x.name,team:x.team,ready:x.ready,bot:x.bot})),
          phase:g.phase,wave:g.wave,capacity:8});
        return;
      }
    }
    if(req.method==='POST'){
      const b=await body(req);
      const room=String(b.room||DEFAULT).toUpperCase().replace(/[^A-Z0-9-]/g,'').slice(0,12)||DEFAULT;
      const g=roomOf(room);
      if(p==='/mp/join'){
        const player=g.addPlayer(String(b.name||'Commander').slice(0,20),b.builder||'ghost');
        if(!player){ json(res,{error:'Room is full or already started.'},409); return; }
        json(res,{id:player.id,team:player.team,room});
        return;
      }
      if(p==='/mp/rejoin'){
        const p=g.rejoin(b.player,b.name);
        if(!p){ json(res,{error:'Session expired. Join the room again.'},404); return; }
        json(res,{ok:true,id:p.id,team:p.team,room});
        return;
      }
      if(p==='/mp/chat'){
        const m=g.say(b.player,b.name,b.text);
        if(!m){ json(res,{error:'Unknown player'},400); return; }
        json(res,{ok:true,message:m});
        return;
      }
      if(p==='/mp/ping'){
        const pl=g.players.find(x=>x.id===b.player);
        if(!pl){ json(res,{error:'Unknown player'},400); return; }
        g.emit('ping',{player:b.player,team:pl.team,x:Number(b.x)||0,y:Number(b.y)||300});
        json(res,{ok:true}); return;
      }
      if(p==='/mp/ready'){ g.setReady(b.player,b.ready); json(res,{ok:true,ready:!!b.ready}); return; }
      if(p==='/mp/start'){
        if(!g.players.some(x=>x.id===b.player)){ json(res,{error:'Unknown player'},400); return; }
        json(res,{ok:g.start()});
        return;
      }
      if(p==='/mp/leave'){
        g.removePlayer(b.player);
        if(g.players.length===0) rooms.delete(room);
        json(res,{ok:true});
        return;
      }
      if(p==='/mp/cmd'){
        const r=g.cmd(b.player,b.type,b.args||{});
        json(res,r,r.ok?200:400);
        return;
      }
    }
    json(res,{error:'Not found'},404);
    return;
  }

  let file=p==='/'?'/index.html':p;
  const full=path.join(root,file);
  if(!full.startsWith(root)){ res.writeHead(403).end('Forbidden'); return; }
  fs.readFile(full,(err,data)=>{
    if(err){ res.writeHead(404).end('Not found'); return; }
    res.writeHead(200,{'Content-Type':types[path.extname(full)]||'application/octet-stream',
      'Cache-Control':(path.extname(full)==='.html'||full.includes(path.sep+'src'+path.sep))?'no-cache':'public, max-age=3600'});
    res.end(data);
  });
});

server.listen(port,host,()=>console.log(`Squadron TD live on http://${host}:${port} (rooms enabled)`));
