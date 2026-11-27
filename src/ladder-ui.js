/* Standalone ladder page controller - zero dependencies. */

const esc = s => String(s ?? '').replace(/[<>&]/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;'}[c]));
const when = ts => {
  if(!ts) return '—';
  const d = new Date(ts), s = Math.floor((Date.now()-ts)/1000);
  if(s < 60) return s+'s ago';
  if(s < 3600) return Math.floor(s/60)+'m ago';
  if(s < 86400) return Math.floor(s/3600)+'h ago';
  return d.toLocaleDateString();
};

async function load(){
  const status = document.querySelector('#status');
  try{
    const [ladderRes, matchRes] = await Promise.all([
      fetch('/ladder').then(r => r.json()),
      fetch('/mp/matches').then(r => r.json())
    ]);
    const players = ladderRes.players || [];
    document.querySelector('#ladder').innerHTML = players.length
      ? `<table><thead><tr><th>#</th><th>COMMANDER</th><th>ELO</th><th>W</th><th>L</th><th>STREAK</th></tr></thead><tbody>`+
        players.map((p,i) => `<tr><td>${i+1}</td><td>${esc(p.name)}</td><td class="rating">${p.rating}</td>`+
          `<td>${p.wins}</td><td>${p.losses}</td><td class="${p.streak>0?'up':p.streak<0?'down':''}">`+
          `${p.streak>0?'▲'+p.streak:p.streak<0?'▼'+Math.abs(p.streak):'—'}</td></tr>`).join('')+
        `</tbody></table>`
      : '<div class="empty">No rated commanders yet. Finish a multiplayer match to appear here.</div>';

    const matches = matchRes.matches || [];
    document.querySelector('#matches').innerHTML = matches.length
      ? matches.map(m => `<div style="padding:6px 0;border-bottom:1px dotted #1d404066">
          <div style="font-family:'Share Tech Mono';font-size:10px;color:var(--muted)">
            ${esc(m.room)} · wave ${m.wave} · ${when(m.at)}</div>
          <div style="font-size:12px;margin-top:2px">
            <b style="color:${m.winner==='A'?'var(--teal)':'var(--red)'}">TEAM ${esc(m.winner)} WINS</b>
            <span style="color:var(--muted)"> · ${(m.players||[]).map(p=>esc(p.name)).join(', ')||'bots only'}</span>
          </div></div>`).join('')
      : '<div class="empty">No archived matches yet.</div>';
    status.textContent = `LIVE · ${ladderRes.total||0} rated commanders · ${matchRes.total||0} archived matches · updated ${when(Date.now())}`;
  }catch(err){
    status.textContent = 'Host unreachable — retrying in 15s ('+(err?.message||'error')+')';
  }
}

load();
setInterval(load, 15000);
