/* ============================================================
   Squadron Tower Defense - interface layer
   ============================================================ */
import { BUILDERS, WAVES, SENDS, ECON, DAMAGE_TYPES, ARMOR_TYPES, getBuilder,
         MUTATORS, TARGETING_MODES, DIFFICULTIES, DMG_LIST, getWave, orbCost, SS_ORBS } from './data.js';
import { Game, Phase, GRID } from './engine.js';
import { render, renderEnemy, getView } from './render.js';
import { Audio } from './audio.js';
import { MPClient } from './mp-client.js';
import { MAP_META, PATCH_NOTES, GAME_VARIANTS, HOW_TO_PLAY } from './official.js';
import { Profile, ACHIEVEMENTS } from './profile.js';
import { ReplayRecorder, Replay, downloadReplay } from './replay.js';
import { loadCareer, saveCareer, levelOf, xpProgress, unlockLevel, isUnlocked, awardMatch } from './progression.js';
import { screenToGrid, GRID_MASK, ISO_CONFIG } from './iso.js';
import { DH, dhScreenToCell, dhPanTo, dhPanBy, dhFocusPlayer, dhClamp, renderDHMini, dhHitTest } from './dh.js';

const $=s=>document.querySelector(s);
const $$=s=>Array.from(document.querySelectorAll(s));
const fmt=n=>Math.floor(n).toLocaleString();

export const UI={
  game:null,
  builderId:'ghost',
  opts:{waves:1,builderMode:'select',mode:'arcade',difficulty:'normal',practice:false,flag:'none',race:'Random'},
  mutators:new Set(),
  muted:false,
  gameSpeed:1,
  mp:null,
  mpMode:false,
  mpJoined:false,
  mpEntered:false,
  selectedTower:null,
  raf:null,
  last:0,
  toastTimer:null,
  recorder:null,
  lastReplay:null,
  replay:null,
  endShown:false,

  init(){
    this.buildBuilderList();
    this.buildMutatorRow();
    this.refreshCareer();
    this.selectBuilder('ghost');
    this.bindSelectOptions();
    this.bindHudButtons();
    this.bindProButtons();
    this.bindKeys();
    $('#startBtn').onclick=()=>this.startGame();
    $('#mpBtn').onclick=()=>this.openMP();
    $('#patchBtn').onclick=()=>this.showPatchNotes(true);
    $('#closePatch').onclick=()=>this.showPatchNotes(false);
    $('#raceSelect').onchange=e=>{ this.opts.race=e.target.value; };
    $('#mpJoin').onclick=()=>this.joinMP();
    $('#mpShare').onclick=()=>this.copyInvite();
    $('#mpResume').onclick=()=>this.resumeMP();
    $('#mpBrowse').onclick=()=>this.browseRooms();
    $('#chatToggle').onclick=()=>this.toggleChat();
    $('#chatInput').addEventListener('keydown',e=>{
      if(e.key==='Enter'){ e.preventDefault(); this.sendChat(); }
    });
    $('#calcOpen').onclick=()=>this.showCalc();
    $('#closeCalc').onclick=()=>$('#calcScreen').classList.add('hidden');
    $('#coachBtn').onclick=()=>this.showCoach(true);
    $('#closeCoach').onclick=()=>this.showCoach(false);
    $('#replayImport').addEventListener('change',e=>this.importReplay(e));
    $('#settingsBtn').onclick=()=>this.showSettings(true);
    $('#closeSettings').onclick=()=>this.showSettings(false);
    $('#volumeRange').oninput=e=>this.setVolume(Number(e.target.value));
    $('#orbRed').onclick=()=>this.buyOrb('red');
    $('#orbBlue').onclick=()=>this.buyOrb('blue');
    $('#orbGreen').onclick=()=>this.buyOrb('green');
    $('#dhMini').addEventListener('click',e=>{
      const r=e.currentTarget.getBoundingClientRect();
      dhPanTo((e.clientX-r.left)/r.width*DH.world.w,(e.clientY-r.top)/r.height*DH.world.h);
    });
    $('#saveBuild').onclick=()=>this.saveBuild();
    $('#loadBuild').onclick=()=>this.loadBuild();
    $('#mpReady').onclick=()=>this.mp?.ready(!this.mpReadyOn);
    $('#mpStart').onclick=()=>this.mp?.start();
    $('#mpLeave').onclick=()=>this.leaveMP();
    $('#againBtn').onclick=()=>this.startGame();
    $('#menuBtn').onclick=()=>this.toMenu();
    $('#resumeBtn').onclick=()=>this.togglePause(false);
    $('#quitBtn').onclick=()=>this.toMenu();
    $('#helpBtn').onclick=()=>this.showHelp(true);
    $('#closeHelp').onclick=()=>this.showHelp(false);
    $('#careerBtn').onclick=()=>this.showCareer(true);
    $('#closeCareer').onclick=()=>this.showCareer(false);
    $('#resetCareer').onclick=()=>{
      if(confirm('Reset all career stats and achievements? This cannot be undone.')){
        Profile.reset(); this.renderCareer(); this.toast('Career profile reset.'); Audio.play('sell');
      }
    };
    $('#labBtn').onclick=()=>this.showLab(true);
    $('#closeLab').onclick=()=>this.showLab(false);
    $('#armorSelect').onchange=()=>this.renderLab();
    $('#replayBtn')?.addEventListener('click',()=>this.openReplay(this.lastReplay));
    $('#replayHudBtn')?.addEventListener('click',()=>this.openReplay(this.lastReplay));
    $('#replayEndBtn').onclick=()=>this.openReplay(this.lastReplay);
    $('#replayMenuBtn').onclick=()=>this.openReplay(this.lastReplay);
    $('#closeReplay').onclick=()=>this.closeReplay();
    $('#replayPlay').onclick=()=>{ if(this.replay) this.replay.playing=!this.replay.playing; this.syncReplayButton(); };
    $('#replaySpeed').onclick=()=>{
      if(!this.replay) return;
      const speeds=[0.5,1,2,4];
      this.replay.speed=speeds[(speeds.indexOf(this.replay.speed)+1)%speeds.length];
      $('#replaySpeed').textContent=this.replay.speed+'×';
    };
    $('#replayScrub').oninput=e=>{ if(this.replay) this.replay.cursor=Number(e.target.value)/10; };
    $('#replayExport').onclick=()=>{ if(this.replay) downloadReplay(this.replay); this.toast('Replay exported.'); };
    this.renderCareer();
    this.renderLab();
    this.loop=this.loop.bind(this);
    requestAnimationFrame(this.loop);
    if(new URLSearchParams(location.search).has('room')) this.openMP();
  },

  /* ---------------- builder select ---------------- */
  buildBuilderList(){
    const list=$('#builderList'); list.innerHTML='';
    BUILDERS.forEach(b=>{
      const el=document.createElement('div');
      el.className='bld-icon'+(b.id===this.builderId?' active':'');
      el.dataset.id=b.id;
      el.style.color=b.color;
      el.innerHTML=`<span class="glyph">${b.glyph}</span><span class="nm">${b.name.slice(0,7)}</span>`;
      el.onclick=()=>this.selectBuilder(b.id);
      list.appendChild(el);
    });
  },

  buildMutatorRow(){
    const row=$('#mutatorRow'); row.innerHTML='';
    MUTATORS.forEach(m=>{
      const el=document.createElement('button');
      el.className='mut-btn'+(m.id==='none'?' active':'');
      el.dataset.id=m.id;
      el.innerHTML=`<span class="mg">${m.glyph}</span>${m.name}`;
      el.title=`${m.name}: ${m.desc}`;
      el.onclick=()=>{
        if(el.classList.contains('locked')) return;
        if(m.id==='none'){ this.mutators.clear(); }
        else if(this.mutators.has(m.id)) this.mutators.delete(m.id);
        else {
          const active=this.mutators.size;
          if(active>=3){ this.toast('Maximum 3 mutators.'); return; }
          this.mutators.add(m.id);
        }
        this.syncMutatorRow();
        Audio.play('click');
      };
      row.appendChild(el);
    });
    this.syncMutatorRow();
  },

  syncMutatorRow(){
    $$('.mut-btn').forEach(el=>{
      const id=el.dataset.id;
      const active=id==='none'?this.mutators.size===0:this.mutators.has(id);
      el.classList.toggle('active',active);
      const cost=MUTATORS.find(m=>m.id===id).cost;
      el.classList.toggle('locked',!active&&this.mutators.size>=3&&cost>0);
    });
  },

  selectBuilder(id){
    if(!isUnlocked(id,loadCareer(),this.opts.mode!=='career')){
      this.toast(`LOCKED — reaches level ${unlockLevel(id)} in CAREER mode.`);
      return;
    }
    this.builderId=id;
    $$('.bld-icon').forEach(e=>e.classList.toggle('active',e.dataset.id===id));
    const b=getBuilder(id);
    $('#builderName').textContent=b.name;
    $('#builderName').style.color=b.color;
    $('#builderPassive').textContent=b.passive;
    $('#builderPortrait').textContent=b.glyph;
    $('#builderPortrait').style.color=b.color;
    $('#builderFlavor').textContent=b.flavor;
    const grid=$('#towerGrid'); grid.innerHTML='';
    b.towers.forEach((t,i)=>{
      const card=document.createElement('div');
      card.className='tcard';
      card.innerHTML=`<span class="tier-tag">T${t.tier}</span>
        <div class="ticon" style="color:${t.color}">${t.glyph}</div>
        <div class="tinfo">
          <div class="tname">${t.name}</div>
          <div class="tup">↳ ${t.up}</div>
          <div class="tstats">${t.dmg[0]}-${t.dmg[1]} dmg · ${t.hp} hp · ${t.cost}m</div>
        </div>`;
      card.onmouseenter=()=>this.inspectTower(t,i);
      card.onclick=()=>this.inspectTower(t,i);
      grid.appendChild(card);
    });
    this.inspectTower(b.towers[5],5);
  },

  inspectTower(t,tier){
    const ab=t.ability;
    $('#inspectPanel').innerHTML=`
      <h3 style="color:${t.color}">${t.name} <small style="color:var(--gold)">→ ${t.up}${t.up2Name?' → '+t.up2Name:''}</small></h3>
      <div class="desc">Tier ${t.tier} blueprint. Sourced from the archived community wiki.</div>
      <div class="row"><span>Cost / upgrades</span><span>${t.cost}m / ${t.upCost}m${t.up2Name?' / '+t.up2Cost+'m':''}</span></div>
      <div class="row"><span>Health</span><span>${t.hp} → ${t.upHp}${t.up2Name?' → '+t.up2Hp:''}</span></div>
      <div class="row"><span>Damage</span><span>${t.dmg[0]}-${t.dmg[1]} → ${t.upDmg[0]}-${t.upDmg[1]}${t.up2Name?' → '+t.up2Dmg[0]+'-'+t.up2Dmg[1]:''}</span></div>
      <div class="row"><span>Attack speed</span><span>${t.as.toFixed(2)}/s</span></div>
      <div class="row"><span>Range</span><span>${t.upRange||t.range}</span></div>
      <div class="row"><span>Damage type</span><span style="color:${DAMAGE_TYPES[t.dmgType].color}">${t.dmgType}</span></div>
      <div class="row"><span>Armor type</span><span style="color:${ARMOR_TYPES[t.armor].color}">${t.armor}</span></div>
      <div class="row"><span>Supply</span><span>${t.supply}</span></div>
      ${ab?`<div class="ability"><b>${ab.name}</b>${ab.desc}${t.upgradeAbility&&t.upgradeAbility.name!==ab.name?`<br><br><b>${t.upgradeAbility.name} (upgrade)</b>${t.upgradeAbility.desc}`:''}${t.up2Ability?`<br><br><b>${t.up2Ability.name} (final)</b>${t.up2Ability.desc}`:''}</div>`:''}
      ${t.up2Name?`<div class="desc" style="margin-top:6px">Final upgrade: <b style="color:var(--gold)">${t.up2Name}</b></div>`:''}
    `;
  },

  bindSelectOptions(){
    $$('.opt-btn').forEach(btn=>{
      btn.onclick=()=>{
        const group=$$('.opt-btn[data-opt="'+btn.dataset.opt+'"]');
        group.forEach(b=>b.classList.remove('active'));
        btn.classList.add('active');
        this.opts[btn.dataset.opt]=btn.dataset.val;
        this.opts.practice=this.opts.mode==='practice'||this.opts.mode==='coop'||this.opts.mode==='1v1';
        this.refreshCareer();
      };
    });
  },

  refreshCareer(){
    const c=loadCareer(),p=xpProgress(c.xp);
    $('#careerBadge').textContent=`LVL ${p.level} · ${c.xp} XP · ${c.wins}W/${c.losses}L`;
    const career=this.opts.mode==='career';
    $$('.bld-icon').forEach(el=>{
      const locked=career&&!isUnlocked(el.dataset.id,c,false);
      el.classList.toggle('locked',locked);
      el.title=locked?`Unlocks at level ${unlockLevel(el.dataset.id)}`:'';
      const old=el.querySelector('.lock'); if(old) old.remove();
      if(locked){ const s=document.createElement('span'); s.className='lock'; s.textContent='🔒'; el.appendChild(s); }
    });
  },

  showSettings(on){
    $('#settingsScreen').classList.toggle('hidden',!on);
    if(on){
      const v=Number(localStorage.getItem('sqtd-volume')||45);
      $('#volumeRange').value=v; $('#volumeValue').textContent=v+'%';
      Audio.volume=v/100;
    }
  },
  setVolume(v){
    Audio.volume=v/100;
    $('#volumeValue').textContent=v+'%';
    localStorage.setItem('sqtd-volume',String(v));
  },

  buyOrb(color){
    if(!this.game) return;
    const ok=this.mpMode?this.mp?.send('orb',{color}):this.game.commands.CmdBuyOrb(color);
    if(ok) this.toast(`${SS_ORBS[color].name} purchased — ${SS_ORBS[color].effect}.`);
    this.updateHUD();
  },

  saveBuild(){
    if(!this.game) return;
    const key='sqtd-build-'+this.game.builder.id;
    const data=this.game.towers.map(t=>({col:t.col,row:t.row,tier:t.tier,upgraded:t.upgraded}));
    localStorage.setItem(key,JSON.stringify(data));
    this.toast(`Saved ${data.length} towers for ${this.game.builder.name}.`);
    Audio.play('click');
  },
  loadBuild(){
    const g=this.game; if(!g||g.currentPhase!==Phase.BUILD) return this.toast('Load during build phase.');
    const key='sqtd-build-'+g.builder.id;
    let data; try{ data=JSON.parse(localStorage.getItem(key)||'[]'); }catch{ data=[]; }
    if(!data.length) return this.toast('No saved build for this builder.');
    for(const d of data){
      const t=g.commands.CmdPlaceTower(d.col,d.row,d.tier);
      if(t&&d.upgraded) g.commands.CmdUpgradeTower(t);
    }
    this.updateHUD();
    this.toast(`Loaded ${data.length} towers (costs apply).`);
    Audio.play('build');
  },

  /* ---------------- career & achievements ---------------- */
  showCareer(on){
    if(on) this.renderCareer();
    $('#careerScreen').classList.toggle('hidden',!on);
    Audio.play('click');
  },

  renderCareer(){
    const s=Profile.summary, p=Profile.data;
    $('#careerSummary').innerHTML=`
      <div class="cs"><b>${s.games}</b><span>MATCHES</span></div>
      <div class="cs"><b>${s.wins}</b><span>WINS</span></div>
      <div class="cs"><b>${s.winRate}%</b><span>WIN RATE</span></div>
      <div class="cs"><b>${fmt(s.kills)}</b><span>KILLS</span></div>
      <div class="cs"><b>${s.bestWave}</b><span>BEST WAVE</span></div>
      <div class="cs"><b>${fmt(s.damage)}</b><span>DAMAGE</span></div>
      <div class="cs"><b>${fmt(s.totalWaves)}</b><span>WAVES PLAYED</span></div>
      <div class="cs"><b>${s.achievements}/${s.totalAchievements}</b><span>MEDALS</span></div>`;
    $('#careerAchievements').innerHTML=ACHIEVEMENTS.map(a=>{
      const got=p.achievements.includes(a.id);
      return `<div class="ach ${got?'got':''}"><span class="ag">${a.glyph}</span>
        <span><b>${a.name}</b><small>${a.desc}</small></span></div>`;
    }).join('');
    $('#careerRecent').innerHTML=p.recent.length?p.recent.map(m=>
      `<div class="cr"><span class="${m.win?'best':''}">${m.win?'WIN':'LOSS'}</span>
       <span>${m.builder.toUpperCase()}</span><span>W${m.wave}</span>
       <span>${m.kills} kills</span><span>${m.mp?'ONLINE':'SOLO'}</span>
       <span>${new Date(m.at).toLocaleDateString()}</span></div>`).join('')
      :'<div class="empty">No matches recorded yet.</div>';
  },

  /* ---------------- command lab ---------------- */
  showLab(on){
    if(on) this.renderLab();
    $('#labScreen').classList.toggle('hidden',!on);
    Audio.play('click');
  },

  renderLab(){
    const sel=$('#armorSelect');
    if(!sel.options.length) Object.keys(ARMOR_TYPES).forEach(a=>{
      const o=document.createElement('option'); o.value=a; o.textContent=a+' armor'; sel.appendChild(o);
    });
    const armor=sel.value||Object.keys(ARMOR_TYPES)[0];
    const best=this.bestDamage(armor);
    const rows=BUILDERS.map(b=>{
      const t=b.towers[5]; if(!t) return null;
      const dps=(t.dmg[0]+t.dmg[1])/2*t.as*DAMAGE_TYPES[t.dmgType].mult[armor];
      const upDps=(t.upDmg[0]+t.upDmg[1])/2*t.as*DAMAGE_TYPES[t.dmgType].mult[armor];
      return {b,t,dps,upDps,score:dps/t.cost};
    }).filter(Boolean).sort((a,b)=>b.score-a.score);
    $('#labSubtitle').textContent=`Tier-6 towers · effective DPS vs ${armor} armor · best type: ${best}`;
    $('#labTable').innerHTML=
      '<div class="cr head"><span>Builder / Tower</span><span>Type</span><span>DPS</span><span>Up DPS</span><span>DPS / 100m</span><span>Ability</span></div>'+
      rows.map(r=>`<div class="cr">
        <span style="color:${r.b.color}">${r.b.name} → ${r.t.name}</span>
        <span style="color:${DAMAGE_TYPES[r.t.dmgType].color}">${r.t.dmgType}${r.t.dmgType===best?' ★':''}</span>
        <span>${Math.round(r.dps)}</span><span>${Math.round(r.upDps)}</span>
        <span class="${r.score===rows[0].score?'best':''}">${Math.round(r.score*100)}</span>
        <span>${r.t.ability?r.t.ability.name:'—'}</span>
      </div>`).join('');
  },

  /* ---------------- tactical replay ---------------- */
  openReplay(data){
    if(!data){ this.toast('No replay available — finish a solo match first.'); return; }
    try{
      this.replay=data instanceof Replay?data:Replay.fromJSON(data);
    }catch{ this.toast('That replay could not be read.'); return; }
    if(!this.replay.frames.length){ this.toast('That replay is empty.'); this.replay=null; return; }
    this.replay.cursor=0; this.replay.playing=true; this.replay.speed=1;
    $('#replaySpeed').textContent='1×';
    $('#replayMeta').textContent=`${this.replay.meta.builder} · ${this.replay.meta.difficulty} · ${this.replay.frames.length} frames · ${this.replay.duration.toFixed(1)}s`;
    $('#replayMarks').innerHTML=this.replay.markers().map(m=>
      `<span class="rm" style="left:${(m.t/Math.max(1,this.replay.duration)*100).toFixed(1)}%">W${m.wave}</span>`).join('');
    $('#replayScreen').classList.remove('hidden');
    this.syncReplayButton();
    this.stepReplay(0);
    Audio.play('click');
  },

  closeReplay(){
    $('#replayScreen').classList.add('hidden');
    this.replay=null;
  },

  syncReplayButton(){
    $('#replayPlay').textContent=this.replay?.playing?'❚❚ PAUSE':'▶ PLAY';
  },

  stepReplay(dt){
    const r=this.replay; if(!r) return;
    if(r.playing) r.cursor=Math.min(r.duration,r.cursor+dt*r.speed);
    if(r.cursor>=r.duration){ r.playing=false; this.syncReplayButton(); }
    const view=r.view(r.cursor);
    render($('#replayCanvas'),view);
    renderEnemy($('#replayMini'),view);
    const scrub=$('#replayScrub');
    scrub.max=Math.max(1,Math.floor(r.duration*10));
    scrub.value=Math.floor(r.cursor*10);
    $('#replayTime').textContent=`${r.cursor.toFixed(1)}s / ${r.duration.toFixed(1)}s · WAVE ${view.wave} · ${view.currentPhase}`;
  },

  /* ---------------- match result ---------------- */
  matchWin(ev){
    if(this.mpMode){
      if(ev?.data?.team) return ev.data.team===this.game?.self?.team;
      return false;
    }
    return !!ev?.data?.win;
  },

  finishMatch(win){
    if(this.endShown && !$('#endScreen').classList.contains('hidden')) return;
    this.endShown=true;
    const g=this.game; if(!g) return;
    $('#endTitle').textContent=win?'VICTORY':'DEFEAT';
    $('#endTitle').style.color=win?'var(--teal)':'var(--red)';
    $('#endDesc').textContent=win?'The enemy Security System has been destroyed.':'Your Security System has fallen.';
    $('#endStats').innerHTML=`Waves survived: ${(g.wave||1)} · Kills: ${g.kills||0} · Leaks: ${g.leaks||0} · Income: ${g.income||0}`;
    this.onGameOver(win);
    const reward=awardMatch(win,g.kills||0,g.stats?.perWave?.length||0);
    $('#endStats').innerHTML+=`<br>Career: LVL ${levelOf(reward.career.xp)} · ${reward.career.xp} XP · +${reward.levelsGained} levels`;
    this.refreshCareer();
    $('#endScreen').classList.remove('hidden');
  },

  onGameOver(win){
    const g=this.game; if(!g) return;
    const result={
      win,
      wave:(g.wave||1),
      kills:g.kills||g.stats?.totals?.kills||0,
      leaks:g.leaks||g.stats?.totals?.leaks||0,
      damage:Math.round(g.damageDealt||g.stats?.totals?.damage||0),
      income:g.income||0,
      builder:g.builder?.id||this.builderId,
      difficulty:g.difficulty?.id||'normal',
      mutators:(g.mutators||[]).map(m=>m.id||m),
      mp:this.mpMode
    };
    const {newly}=Profile.recordMatch(result);
    if(!this.mpMode && this.recorder) this.lastReplay=this.recorder.toJSON();
    if(newly.length){
      const names=newly.map(a=>`${a.glyph} ${a.name}`).join(' · ');
      this.toast('MEDAL UNLOCKED — '+names);
      $('#endStats').insertAdjacentHTML('beforeend',
        `<div class="unlocks"><span>NEW MEDALS</span><b>${this.escape(names)}</b></div>`);
    }
    this.renderCareer();
  },

  importReplay(e){
    const file=e.target.files?.[0]; if(!file) return;
    const reader=new FileReader();
    reader.onload=()=>{
      try{ this.openReplay(JSON.parse(reader.result)); }
      catch{ this.toast('Could not read that replay file.'); }
    };
    reader.readAsText(file);
    e.target.value='';
  },

  showCoach(on){
    if(!this.game) return;
    $('#coachScreen').classList.toggle('hidden',!on);
    if(!on) return;
    const g=this.game,w=getWave(g.wave);
    const best=this.bestDamage(w.armor);
    const towers=g.towers||[];
    const fitted=g.builder.towers.map(t=>({t,score:
      ((t.dmg[0]+t.dmg[1])/2)*t.as*DAMAGE_TYPES[t.dmgType].mult[w.armor]/t.cost}))
      .sort((a,b)=>b.score-a.score);
    const dps=towers.reduce((s,t)=>s+((t.dmg[0]+t.dmg[1])/2)*t.as*
      DAMAGE_TYPES[t.dmgType].mult[w.armor],0);
    const totalHp=w.hp*w.count*(g.opts?.waves||1);
    const eta=dps>0?Math.round(totalHp/dps):null;
    $('#coachSubtitle').textContent=`Wave ${g.wave}: ${w.name} · ${w.count} units · ${w.hp} HP each · ${w.armor} armor · ${w.dmgType} damage`;
    $('#coachAdvice').innerHTML=`
      <div class="tip"><b>Counter:</b> ${best} is strongest against ${w.armor} armor (${Math.round(DAMAGE_TYPES[best].mult[w.armor]*100)}%). ${w.boss?'This is a BOSS wave — bring slows and single-target damage.':''}</div>
      <div class="tip"><b>Best value in your builder:</b> ${fitted[0].t.name} → ${fitted[0].t.up} (${Math.round(fitted[0].score*100)} DPS per 100 minerals).</div>
      <div class="tip ${dps<totalHp/45?'warn':''}"><b>Your current DPS vs this wave:</b> ${Math.round(dps)} · wave HP ${fmt(totalHp)} · estimated clear ${eta?eta+'s':'n/a'}. ${dps<totalHp/45?'Consider another tower before starting.':'Defense looks adequate.'}</div>
      <div class="tip"><b>Tip:</b> ${w.boss?'Place tanks in front and ranged debuffs behind.':'Spread towers so a single send cannot disable your whole line.'}</div>
    `;
    Audio.play('click');
  },

  showPatchNotes(on){
    if(on){
      $('#patchContent').innerHTML=`<p>Map: ${MAP_META.name} · version v${MAP_META.version.major}.${MAP_META.version.minor} · ${MAP_META.author.name} · ${MAP_META.maxPlayers} players · archive ${MAP_META.version.archiveFilename}</p>`+
        PATCH_NOTES.map(p=>`<h3>Version ${p.version} — ${p.date}</h3>`+p.items.map(i=>`<div>${i}</div>`).join('')).join('')+
        `<h3>Official game variants</h3>`+GAME_VARIANTS.map(v=>`<div>${v.name} — ${v.desc}</div>`).join('')+
        `<h3>How to play (verbatim)</h3>`+HOW_TO_PLAY.basic.concat(HOW_TO_PLAY.win,HOW_TO_PLAY.advanced).map(i=>`<div>${i}</div>`).join('');
    }
    $('#patchScreen').classList.toggle('hidden',!on);
  },

  /* ---------------- multiplayer ---------------- */
  openMP(){
    const sel=$('#mpBuilder');
    if(!sel.options.length) BUILDERS.forEach(b=>{
      const o=document.createElement('option'); o.value=b.id; o.textContent=b.name; sel.appendChild(o);
    });
    sel.value=this.builderId;
    const params=new URLSearchParams(location.search);
    const room=(params.get('room')||localStorage.getItem('sqtd-room')||'PUBLIC').toUpperCase();
    $('#mpRoom').value=room;
    $('#mpName').value=localStorage.getItem('sqtd-name')||'Commander';
    $('#mpResume').disabled=!localStorage.getItem('sqtd-id-'+room);
    $('#mpRoomList').classList.add('hidden');
    this.mpReadyOn=false;
    $('#mpReady').textContent='READY';
    $('#mpPlayers').textContent='Not connected.';
    $('#mpStatus').textContent='';
    $('#mpReady').disabled=true; $('#mpStart').disabled=true; $('#mpLeave').disabled=true; $('#mpShare').disabled=true;
    $('#mpInvite').textContent='';
    $('#mpScreen').classList.remove('hidden');
    Audio.play('click');
  },

  async joinMP(){
    const name=$('#mpName').value.trim()||'Commander';
    const builder=$('#mpBuilder').value;
    const raw=$('#mpRoom').value.trim().toUpperCase().replace(/[^A-Z0-9-]/g,'')||'PUBLIC';
    $('#mpRoom').value=raw;
    $('#mpStatus').textContent='Connecting to host…';
    try{
      this.mp=new MPClient('',raw);
      this.mp.onState=snap=>this.onMPState(snap);
      const r=await this.mp.join(name,builder,raw,$('#mpGameMode').value);
      this.mpJoined=true;
      localStorage.setItem('sqtd-room',raw);
      localStorage.setItem('sqtd-id-'+raw,r.id);
      localStorage.setItem('sqtd-name',name);
      $('#mpStatus').textContent=`Connected as ${r.id} · Team ${r.team} · Room ${r.room}`;
      $('#mpReady').disabled=false; $('#mpLeave').disabled=false; $('#mpShare').disabled=false;
      const link=location.origin+location.pathname+'?room='+encodeURIComponent(r.room);
      $('#mpInvite').textContent=link;
      Audio.play('click');
    }catch(e){
      $('#mpStatus').textContent='Connection failed: '+e.message;
      this.mp=null;
    }
  },

  copyInvite(){
    const link=$('#mpInvite').textContent||location.origin+location.pathname+'?room='+$('#mpRoom').value;
    if(navigator.clipboard) navigator.clipboard.writeText(link).then(()=>this.toast('Invite link copied.')).catch(()=>{});
    else this.toast('Invite link: '+link);
  },

  async resumeMP(){
    const room=$('#mpRoom').value.trim().toUpperCase()||'PUBLIC';
    const id=localStorage.getItem('sqtd-id-'+room);
    if(!id){ this.toast('No saved session for this room.'); return; }
    $('#mpStatus').textContent='Resuming session…';
    this.mp=new MPClient('',room);
    this.mp.onState=s=>this.onMPState(s);
    try{
      const r=await this.mp.rejoin(id,$('#mpName').value||'Commander');
      if(!r.ok) throw new Error(r.error||'Session expired');
      this.mpJoined=true;
      $('#mpStatus').textContent=`Resumed as ${r.id} · Team ${r.team} · Room ${room}`;
      $('#mpReady').disabled=false; $('#mpLeave').disabled=false; $('#mpShare').disabled=false;
      $('#mpInvite').textContent=location.origin+location.pathname+'?room='+room;
      Audio.play('click');
    }catch(e){
      $('#mpStatus').textContent='Resume failed: '+e.message;
      localStorage.removeItem('sqtd-id-'+room);
      this.mp=null;
    }
  },

  async browseRooms(){
    $('#mpRoomList').classList.remove('hidden');
    $('#mpRoomList').textContent='Loading rooms…';
    try{
      const r=await fetch('/mp/rooms').then(x=>x.json());
      const rooms=r.rooms||[];
      $('#mpRoomList').innerHTML=rooms.length?rooms.map(x=>
        `<div class="mp-room" data-room="${x.id}"><b>${x.id}</b><span>${x.humans}/${8} humans · ${x.phase} · wave ${x.wave}${x.full?' · FULL':''}</span></div>`
      ).join(''):'<div class="mp-room">No rooms yet — create one by joining.</div>';
      $$('.mp-room[data-room]').forEach(el=>el.onclick=()=>{
        $('#mpRoom').value=el.dataset.room;
        $('#mpRoomList').classList.add('hidden');
        Audio.play('click');
      });
    }catch(e){ $('#mpRoomList').textContent='Could not load rooms.'; }
  },

  toggleChat(){
    const box=$('#chatBox'), collapsed=box.classList.toggle('collapsed');
    $('#chatToggle').textContent=collapsed?'+':'−';
  },

  sendChat(){
    const inp=$('#chatInput'),text=inp.value.trim();
    if(!text||!this.mp) return;
    inp.value='';
    this.mp.chat(text,$('#mpName').value||'Commander');
  },

  renderChat(){
    if(!this.game||!this.game.chat) return;
    const team=this.game.self?.team||'A';
    $('#chatTeam').textContent='TEAM '+team;
    const rows=this.game.chat.filter(m=>m.team===team)
      .map(m=>`<div class="msg ${m.id===this.mp?.id?'own':''}"><b>${this.escape(m.name)}:</b> ${this.escape(m.text)}</div>`);
    $('#chatLog').innerHTML=rows.join('')||'<div class="msg ev">No messages yet.</div>';
    const log=$('#chatLog'); log.scrollTop=log.scrollHeight;
  },

  onMPState(snap){
    if(this.mpMode) return;
    // lobby view
    if(snap.phase==='Lobby'&&!this.mpEntered){
      const me=snap.players.find(p=>p.id===this.mp.id);
      this.mpReadyOn=!!(me&&me.ready);
      $('#mpReady').textContent=this.mpReadyOn?'UNREADY':'READY';
      $('#mpStart').disabled=!this.mpJoined;
      const slots=[];
      for(let i=0;i<8;i++){
        const p=snap.players[i];
        slots.push(p
          ? `<div class="mp-slot teams${p.team}"><b>${this.escape(p.name)}${p.bot?' BOT':''}</b><small>TEAM ${p.team} · ${p.builderId.toUpperCase()}</small><br><small class="rd">${p.ready?'READY':'WAITING'}</small></div>`
          : `<div class="mp-slot"><b>OPEN SLOT</b><small>waiting for commander</small></div>`);
      }
      $('#mpPlayers').innerHTML=slots.join('');
      $('#mpStatus').textContent=`${snap.players.length}/8 players · ${snap.phase}`;
    }
    if(snap.phase!=='Lobby'&&this.mp.view&&!this.mpEntered) this.enterMPGame();
  },

  escape(s){ return String(s).replace(/[<>&]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;'}[c])); },

  enterMPGame(){
    if(!this.mp||!this.mp.view) return;
    this.mpEntered=true; this.mpMode=true; this.endShown=false;
    this.game=this.mp.view;
    this.game.dhEnabled=true;
    dhFocusPlayer();
    $('#selectScreen').classList.add('hidden');
    $('#mpScreen').classList.add('hidden');
    $('#hud').classList.remove('hidden');
    $('#endScreen').classList.add('hidden');
    this.buildTowerButtons();
    this.buildSendButtons();
    $('#chatBox').classList.remove('hidden','collapsed');
    $('#chatToggle').textContent='−';
    this.renderChat();
    this.toast(`Team ${this.game.self.team} · defend the Security System!`);
    Audio.play('wave');
    this.updateHUD();
  },

  async leaveMP(){
    if(this.mp) await this.mp.leave();
    this.mp=null; this.mpMode=false; this.mpEntered=false; this.mpJoined=false;
    this.game=null;
    $('#chatBox').classList.add('hidden');
    $('#calcScreen').classList.add('hidden');
    $('#mpScreen').classList.add('hidden');
    $('#hud').classList.add('hidden');
    $('#selectScreen').classList.remove('hidden');
    this.toMenu();
  },

  /* ---------------- game setup ---------------- */
  startGame(){
    this.mpMode=false; this.mpEntered=false;
    this.game=new Game({
      builder:this.opts.builderMode==='chaos'?'chaos':this.builderId,
      waves:parseInt(this.opts.waves,10),
      builderMode:this.opts.builderMode,
      mutators:Array.from(this.mutators),
      difficulty:this.opts.difficulty,
      practice:this.opts.practice,
      flag:this.opts.flag,
      race:this.opts.race
    });
    this.recorder=new ReplayRecorder(this.game);
    this.endShown=false;
    this.gameSpeed=1;
    $('#speedBtnTop').textContent='1×';
    $('#targetBtn').textContent='◎ CLOSEST';
    $('#statsScreen').classList.add('hidden');
    Audio.ensure();
    this.selectedTower=null;
    $('#selectScreen').classList.add('hidden');
    $('#hud').classList.remove('hidden');
    $('#endScreen').classList.add('hidden');
    $('#pauseScreen').classList.add('hidden');
    $('#chatBox').classList.add('hidden');
    this.game.paused=false;
    this.game.dhEnabled=true;
    dhFocusPlayer();
    this.buildTowerButtons();
    this.buildSendButtons();
    this.toast('Build your defense — waves begin when the timer expires.');
    this.updateHUD();
  },

  toMenu(){
    this.game=null;
    $('#hud').classList.add('hidden');
    $('#selectScreen').classList.remove('hidden');
    $('#endScreen').classList.add('hidden');
    $('#pauseScreen').classList.add('hidden');
    $('#helpScreen').classList.add('hidden');
  },

  buildTowerButtons(){
    const box=$('#towerButtons'); box.innerHTML='';
    this.game.builder.towers.forEach((t,i)=>{
      const el=document.createElement('button');
      el.className='tbtn'; el.dataset.tier=i;
      el.innerHTML=`<span class="tier-num">${i+1}</span>
        <span class="ti" style="color:${t.color}">${t.glyph}</span>
        <span class="tx"><span class="tn">${t.name}</span><span class="td">${t.dmg[0]}-${t.dmg[1]} · ${t.dmgType}</span></span>
        <span class="cost">${t.cost}m</span>`;
      el.onclick=()=>{
        this.game.selectTier(i);
        this.selectedTower=null;
        this.updateHUD();
      };
      el.onmouseenter=e=>this.showTooltip(e,`${t.name} → ${t.up}`,[
        ['Cost',`${t.cost}m / ${t.upCost}m`],['Health',`${t.hp} → ${t.upHp}`],
        ['Damage',`${t.dmg[0]}-${t.dmg[1]}`],['Attack type',t.dmgType],['Armor',t.armor],
        ['Range',String(t.range)],['Supply',String(t.supply)]
      ],t.ability?`<b>${t.ability.name}</b><br>${t.ability.desc}`:'');
      el.onmouseleave=()=>this.hideTooltip();
      box.appendChild(el);
    });
  },

  buildSendButtons(){
    const box=$('#sendButtons'); box.innerHTML='';
    SENDS.forEach((s,i)=>{
      const el=document.createElement('button');
      el.className='sbtn'; el.dataset.send=i;
      el.innerHTML=`<span class="si" style="color:${s.color}">${s.glyph}</span>
        <span class="tx"><span class="sn">${s.name} ×${s.count}</span><span class="sd">+${s.income} income</span></span>
        <span class="cost">${s.gas}g</span>`;
      el.onclick=()=>{ this.game.commands.CmdBuySend(i); this.updateHUD(); };
      el.onmouseenter=e=>this.showTooltip(e,s.name,[
        ['Gas',`${s.gas} gas`],['Income',`+${s.income}/round`],['Health',String(s.hp)],
        ['Damage',`${s.dmg[0]}-${s.dmg[1]}`],['Attack type',s.dmgType],['Armor',s.armor]
      ],'Sent to the enemy lane on the next combat round.');
      el.onmouseleave=()=>this.hideTooltip();
      box.appendChild(el);
    });
  },

  /* ---------------- HUD ---------------- */
  updateHUD(){
    const g=this.game; if(!g) return;
    const w=getWave(g.wave);
    $('#hudWave').textContent=g.wave;
    $('#hudWaveName').textContent=w.name;
    const phase=g.currentPhase;
    $('#hudPhase').textContent=phase===Phase.BUILD?'BUILD PHASE':phase===Phase.COMBAT?'COMBAT PHASE':phase===Phase.ROUND_END?'ROUND END':'GAME OVER';
    $('#hudTimer').textContent=phase===Phase.BUILD?Math.ceil(Math.max(0,g.timer)):'--';
    $('#hudMinerals').textContent=fmt(g.minerals);
    $('#hudGas').textContent=fmt(g.gas);
    $('#hudIncome').textContent=fmt(g.income);
    $('#hudSupply').textContent=`${fmt(g.supplyUsed)}/${fmt(g.supplyMax)}`;

    const pss=g.lanes.player.ss, ess=g.lanes.enemy.ss;
    $('#ssPlayerBar').style.width=(pss.fraction*100)+'%';
    $('#ssEnemyBar').style.width=(ess.fraction*100)+'%';
    $('#ssPlayerText').textContent=`${fmt(pss.hp)}/${fmt(pss.maxHp)}`;
    $('#ssEnemyText').textContent=`${fmt(ess.hp)}/${fmt(ess.maxHp)}`;

    const build=phase===Phase.BUILD;
    $('#phaseHint').textContent=build?'- place your defense':'- fighters are in the field';
    $('#startWaveBtn').disabled=!build;
    $('#startWaveBtn').style.opacity=build?'1':'0.35';

    $$('.tbtn').forEach((el,i)=>{
      const t=g.builder.towers[i];
      el.classList.toggle('selected',g.selectedTier===i);
      el.disabled=!build||g.minerals<t.cost||g.supplyLeft<t.supply;
    });
    $$('.sbtn').forEach((el,i)=>{ el.disabled=g.gas<SENDS[i].gas; });

    const gc=ECON.gasUpgradeCost+g.board.gasLevel*ECON.gasUpgradeStep;
    const sc=ECON.speedUpgradeCost+g.board.speedLevel*ECON.speedUpgradeStep;
    const uc=ECON.supplyUpgradeCost+(g.supplyMax-ECON.startSupply)/ECON.supplyPerUpgrade*ECON.supplyUpgradeStep;
    const ec=ECON.ssUpgradeCost+g.board.ssLevel*ECON.ssUpgradeStep;
    const rate=(EconomyRate(g)).toFixed(1);
    $('#workerBtn').innerHTML=`<b>[W] WORKER</b> ${g.workerCost}m<small>${g.workers} workers · ${rate} gas/sec · next +5m</small>`;
    $('#workerBtn').disabled=!build||g.minerals<g.workerCost;
    $('#gasBtn').innerHTML=`<b>[G] GAS FLOW</b> ${gc}m<small>level ${g.board.gasLevel} · +30% per level</small>`;
    $('#gasBtn').disabled=!build||g.minerals<gc;
    $('#speedBtn').innerHTML=`<b>[S] WORKER SPEED</b> ${sc}m<small>level ${g.board.speedLevel} · +22% per level</small>`;
    $('#speedBtn').disabled=!build||g.minerals<sc;
    $('#supplyBtn').innerHTML=`<b>[A] SUPPLY +${ECON.supplyPerUpgrade}</b> ${Math.round(uc)}m<small>${g.supplyUsed}/${g.supplyMax} used</small>`;
    $('#supplyBtn').disabled=!build||g.minerals<uc||g.supplyMax>=ECON.maxSupply;
    $('#ssUpBtn').innerHTML=`<b>SECURITY SYSTEM UPGRADE</b> ${ec}g<small>+${ECON.ssUpgradeHp} HP · +4 income</small>`;
    $('#ssUpBtn').disabled=g.gas<ec;
    const roster=$('#teamRoster');
    if(roster){
      let rows;
      if(Array.isArray(g.players)&&g.players.length){
        const myTeam=g.self?.team||(g.players[0]?.team)||'A';
        rows=g.players.filter(p=>p.team===myTeam).map(p=>
          `<div class="tr"><b>${this.escape(p.name||p.id)}</b><span>${p.towers?.length||p.towers||0} towers · ${p.leaks||0} leaks</span></div>`);
      } else {
        const n=g.towers?.length||0, wave=g.wave||1;
        rows=[
          `<div class="tr"><b>YOU (P1)</b><span>${n} towers · ${g.leaks||0} leaks</span></div>`,
          `<div class="tr"><b>ALLY 2</b><span>${Math.max(2,wave)} towers · 0 leaks</span></div>`,
          `<div class="tr"><b>ALLY 3</b><span>${Math.max(2,wave-1)} towers · 0 leaks</span></div>`,
          `<div class="tr"><b>ALLY 4</b><span>${Math.max(1,wave-2)} towers · 0 leaks</span></div>`
        ];
      }
      roster.innerHTML=rows.join('');
    }
    const orbState=this.mpMode?(g.players?.find(p=>p.id===this.mp?.id)?.team||'A'):null;
    for(const c of ['red','blue','green']){
      const owned=this.mpMode?(g.ssOrbs?.[orbState]?.[c]||0):(g.ssOrbs?.[c]||0);
      const cost=orbCost(c,owned);
      const el=$(`#orb${c[0].toUpperCase()+c.slice(1)}`);
      el.textContent=`${SS_ORBS[c].glyph} ${c.toUpperCase()} ${cost}g`;
      el.disabled=g.gas<cost;
    }

    $('#waveIntel').innerHTML=`
      <div class="tag" style="color:${DAMAGE_TYPES[w.dmgType].color}">${DAMAGE_TYPES[w.dmgType].glyph} ${w.dmgType} damage</div>
      <div class="tag" style="color:${ARMOR_TYPES[w.armor].color}">${ARMOR_TYPES[w.armor].glyph} ${w.armor} armor</div>
      <div class="tag">${w.count} creeps${w.boss?' · BOSS':''}</div>
      <div class="tag">${w.hp.toLocaleString()} HP each</div>
      <div class="tag">DR ${Math.round(w.dr*100)}%</div>
      <div style="margin-top:6px">Next: <b>${getWave(g.wave+1).name}</b></div>
      <div style="margin-top:4px;color:var(--gold)">COUNTER: <b style="color:${DAMAGE_TYPES[this.bestDamage(w.armor)].color}">${this.bestDamage(w.armor)}</b></div>
    `;
  },

  bindHudButtons(){
    $('#workerBtn').onclick=()=>{ this.game?.commands.CmdBuyWorker(); this.updateHUD(); };
    $('#gasBtn').onclick=()=>{ this.game?.commands.CmdUpgradeGas(); this.updateHUD(); };
    $('#speedBtn').onclick=()=>{ this.game?.commands.CmdUpgradeSpeed(); this.updateHUD(); };
    $('#supplyBtn').onclick=()=>{ this.game?.commands.CmdUpgradeSupply(); this.updateHUD(); };
    $('#ssUpBtn').onclick=()=>{ this.game?.commands.CmdUpgradeSS(); this.updateHUD(); };
    $('#startWaveBtn').onclick=()=>{ if(this.game?.commands.CmdStartWave()){ Audio.play('wave'); } this.updateHUD(); };
    $('#pauseBtn').onclick=()=>this.togglePause(true);

    const canvas=$('#game');
    let dhDrag=false,dhLast={x:0,y:0};
    canvas.addEventListener('mousedown',e=>{
      if(this.game?.dhEnabled&&(e.button===1||e.button===2||!this.game.selectedTier)){
        dhDrag=true; dhLast={x:e.clientX,y:e.clientY};
      }
    });
    window.addEventListener('mouseup',()=>{dhDrag=false});
    canvas.addEventListener('mousemove',e=>{
      if(!this.game) return;
      const r=canvas.getBoundingClientRect();
      const sx=e.clientX-r.left, sy=e.clientY-r.top;
      if(this.game.dhEnabled&&dhDrag){ dhPanBy(-(e.clientX-dhLast.x),-(e.clientY-dhLast.y)); dhLast={x:e.clientX,y:e.clientY}; return; }
      if(this.game.dhEnabled){
        const hit=dhHitTest(sx,sy,this.game), tip=$('#tooltip');
        if(hit){
          tip.innerHTML=`<h4 style="color:var(--cyan)">${this.escape(hit.name)}</h4>`+
            `<div class="r"><span>${hit.kind==='tower'?'TOWER':'UNIT'}</span><span>${hit.upgraded?'UPGRADED':''}</span></div>`+
            `<div class="r"><span>HP</span><span>${hit.hp}/${hit.maxHp}</span></div>`+
            (hit.dmg?`<div class="r"><span>Damage</span><span>${Array.isArray(hit.dmg)?hit.dmg.join('-')+'/s':hit.dmg}</span></div>`:'')+
            `<div class="r"><span>Armor</span><span>${hit.armor}</span></div>`+
            `<div class="r"><span>Type</span><span>${hit.type}</span></div>`;
          tip.classList.remove('hidden');
          tip.style.left=Math.min(window.innerWidth-280,e.clientX+14)+'px';
          tip.style.top=Math.min(window.innerHeight-160,e.clientY+14)+'px';
        } else tip.classList.add('hidden');
      }
      const tile=this.tileFromEvent(e);
      this.game.hoverTile=tile;
      canvas.style.cursor=tile?'pointer':'default';
    });
    canvas.addEventListener('mouseleave',()=>{ if(this.game) this.game.hoverTile=null; });
    canvas.addEventListener('click',e=>{
      if(!this.game||this.game.paused) return;
      if(e.shiftKey&&this.mpMode){
        const rect=canvas.getBoundingClientRect();
        const {s,ox,oy}=getView(rect.width,rect.height);
        this.mp?.ping((e.clientX-rect.left-ox)/s,(e.clientY-rect.top-oy)/s);
        this.toast('Ping sent to your team.');
        return;
      }
      const tile=this.tileFromEvent(e); if(!tile) return;
      const cell=this.game.board.cell(tile.col,tile.row);
      if(this.game.selectedTier>=0){
        const ok=this.game.commands.CmdPlaceTower(tile.col,tile.row,this.game.selectedTier);
        if(ok) this.selectedTower=cell.tower;
        this.updateHUD();
        return;
      }
      if(cell&&cell.tower){
        this.selectedTower=cell.tower;
        const lv=cell.tower.level||0;
        const stage=lv===0?cell.tower.def.up:lv===1?cell.tower.def.up2Name:null;
        this.toast(`Selected ${cell.tower.def.name}${stage?' → '+stage:''}. Click again to upgrade.`);
        if(this.game.currentPhase===Phase.BUILD&&stage){
          const cost=lv===0?cell.tower.def.upCost:cell.tower.def.up2Cost;
          if(this.game.minerals>=cost){ this.game.commands.CmdUpgradeTower(cell.tower); this.updateHUD(); }
        }
      }
    });
    canvas.addEventListener('contextmenu',e=>{
      e.preventDefault();
      if(!this.game) return;
      const tile=this.tileFromEvent(e); if(!tile) return;
      const cell=this.game.board.cell(tile.col,tile.row);
      if(cell&&cell.tower){ const r=this.game.commands.CmdSellTower(cell.tower); if(r){ Audio.play('sell'); this.toast(`Tower sold for ${r} minerals.`); } this.updateHUD(); }
    });
  },

  bindProButtons(){
    $('#speedBtnTop').onclick=()=>this.cycleSpeed();
    $('#muteBtn').onclick=()=>this.toggleMute();
    $('#targetBtn').onclick=()=>this.cycleTargeting();
    $('#statsBtn').onclick=()=>this.showStats(true);
    $('#closeStats').onclick=()=>this.showStats(false);
    $('#exportBtn').onclick=()=>this.exportLog();
  },

  cycleSpeed(){
    if(!this.game) return;
    this.gameSpeed=this.gameSpeed===1?2:1;
    this.game.speed=this.gameSpeed;
    $('#speedBtnTop').textContent=this.gameSpeed+'×';
    Audio.play('click');
  },

  toggleMute(){
    this.muted=!this.muted; Audio.muted=this.muted;
    $('#muteBtn').textContent=this.muted?'×':'♪';
    $('#muteBtn').classList.toggle('off',this.muted);
  },

  cycleTargeting(){
    if(!this.game) return;
    const i=TARGETING_MODES.findIndex(m=>m.id===this.game.targeting);
    const next=TARGETING_MODES[(i+1)%TARGETING_MODES.length];
    this.game.targeting=next.id;
    if(this.mpMode&&this.mp) this.mp.setTargeting(next.id);
    $('#targetBtn').textContent=next.glyph+' '+next.name.toUpperCase().slice(0,8);
    this.toast('Targeting priority: '+next.name+' — '+next.desc);
    Audio.play('click');
  },

  showStats(on){
    if(!this.game) return;
    $('#statsScreen').classList.toggle('hidden',!on);
    if(!on) return;
    const g=this.game,t=g.stats.totals;
    $('#statsSummary').textContent=
      `Wave ${g.wave} · Builder ${g.builder.name} · Difficulty ${g.difficulty.name} · `+
      `Kills ${t.kills} · Leaks ${t.leaks} · Damage ${Math.round(t.damage).toLocaleString()} · `+
      `Sends ${t.sends} · Income ${g.income}`;
    $('#statsTable').innerHTML='<div class="sr"><span>WAVE</span><span>KILLS</span><span>LEAKS</span><span>DAMAGE</span><span>INCOME</span><span>MINERALS</span><span>SS HP</span></div>'+
      g.stats.perWave.map(w=>`<div class="sr"><span>${w.wave}</span><span>${w.kills}</span><span>${w.leaks}</span><span>${w.damage}</span><span>${w.income}</span><span>${w.minerals}</span><span>${w.ss}</span></div>`).join('');
    this.drawStatsChart();
  },

  drawStatsChart(){
    const c=$('#statsChart'),ctx=c.getContext('2d'),g=this.game;
    const w=c.width,h=c.height;
    ctx.clearRect(0,0,w,h);
    ctx.fillStyle='#071317';ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#1d4040';ctx.lineWidth=1;
    for(let i=1;i<5;i++){ctx.beginPath();ctx.moveTo(0,h*i/5);ctx.lineTo(w,h*i/5);ctx.stroke();}
    const rows=g.stats.perWave;
    if(rows.length<2){ ctx.fillStyle='#7a9a94';ctx.font='13px Rajdhani';ctx.fillText('Play at least one full wave to see the graph.',20,30);return; }
    const series=[
      {key:'kills',color:'#3fd9b0',max:Math.max(5,...rows.map(r=>r.kills))},
      {key:'leaks',color:'#ff5b5b',max:Math.max(5,...rows.map(r=>r.leaks))},
      {key:'income',color:'#e8b44a',max:Math.max(5,...rows.map(r=>r.income))}
    ];
    series.forEach(s=>{
      ctx.strokeStyle=s.color;ctx.lineWidth=2;ctx.beginPath();
      rows.forEach((r,i)=>{
        const x=20+i/(rows.length-1)*(w-40), y=h-20-(r[s.key]/s.max)*(h-40);
        i?ctx.lineTo(x,y):ctx.moveTo(x,y);
      });
      ctx.stroke();
    });
    ctx.font='11px Rajdhani';
    series.forEach((s,i)=>{ ctx.fillStyle=s.color;ctx.fillText(s.key.toUpperCase(),20+i*80,18); });
  },

  bestDamage(armor){
    return DMG_LIST.reduce((best,t)=>
      DAMAGE_TYPES[t].mult[armor]>DAMAGE_TYPES[best].mult[armor]?t:best,'Normal');
  },

  showCalc(){
    if(!this.game) return;
    const g=this.game;
    const next=getWave(g.wave);
    const armor=next.armor;
    const best=this.bestDamage(armor);
    $('#calcSubtitle').textContent=`Effective DPS vs ${next.name} — ${armor} armor · best type: ${best}`;
    const rows=g.builder.towers.map(t=>{
      const dps=(t.dmg[0]+t.dmg[1])/2*t.as*DAMAGE_TYPES[t.dmgType].mult[armor];
      const upDps=(t.upDmg[0]+t.upDmg[1])/2*t.as*DAMAGE_TYPES[t.dmgType].mult[armor];
      return {t,dps,upDps,score:dps/t.cost};
    }).sort((a,b)=>b.score-a.score);
    $('#calcTable').innerHTML=
      '<div class="cr head"><span>Tower</span><span>Type</span><span>DPS</span><span>Up DPS</span><span>DPS / 100m</span></div>'+
      rows.map(r=>`<div class="cr">
        <span>${r.t.name} → ${r.t.up}</span>
        <span style="color:${DAMAGE_TYPES[r.t.dmgType].color}">${r.t.dmgType}</span>
        <span>${Math.round(r.dps)}</span><span>${Math.round(r.upDps)}</span>
        <span class="${r.score===rows[0].score?'best':''}">${Math.round(r.score*100)}</span>
      </div>`).join('');
    $('#calcScreen').classList.remove('hidden');
  },

  exportLog(){
    if(!this.game) return;
    const data={
      version:'1.0', builder:this.game.builder.name, difficulty:this.game.difficulty.id,
      waves:this.game.opts.waves, mutators:this.game.mutators,
      stats:this.game.stats, log:this.game.log
    };
    const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
    const a=document.createElement('a');
    a.href=URL.createObjectURL(blob);
    a.download=`squadron-td-match-${Date.now()}.json`;
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),2000);
    this.toast('Match log exported.');
  },

  tileFromEvent(e){
    const canvas=$('#game'),rect=canvas.getBoundingClientRect();
    const sx=e.clientX-rect.left, sy=e.clientY-rect.top;
    if(this.game?.dhEnabled) return dhScreenToCell(sx,sy);
    const {s,ox,oy}=getView(rect.width,rect.height);
    const wx=(sx-ox)/s, wy=(sy-oy)/s;
    return screenToGrid(wx,wy);
  },

  bindKeys(){
    window.addEventListener('keydown',e=>{
      if(!this.game||$('#hud').classList.contains('hidden')) return;
      // Never hijack keys while typing in chat or any other input.
      if(e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement||e.target?.isContentEditable) return;
      if(e.key==='Escape'){ this.togglePause(!this.game.paused); return; }
      if(e.key==='h'||e.key==='H'){ this.showHelp($('#helpScreen').classList.contains('hidden')); return; }
      if(e.key==='F5'){ e.preventDefault(); this.cycleTargeting(); return; }
      if(e.key==='m'||e.key==='M'){ this.toggleMute(); return; }
      if(this.game.paused||this.game.over) return;
      if(e.key>='1'&&e.key<='6'){ this.game.selectTier(parseInt(e.key)-1); this.selectedTower=null; this.updateHUD(); }
      if(e.key==='w'||e.key==='W') this.game.commands.CmdBuyWorker();
      if(e.key==='g'||e.key==='G') this.game.commands.CmdUpgradeGas();
      if(e.key==='s'||e.key==='S') this.game.commands.CmdUpgradeSpeed();
      if(e.key==='a'||e.key==='A') this.game.commands.CmdUpgradeSupply();
      if(e.key==='Enter') this.game.commands.CmdStartWave();
      this.updateHUD();
    });
  },

  togglePause(on){
    if(!this.game||this.game.over) return;
    this.game.paused=on;
    $('#pauseScreen').classList.toggle('hidden',!on);
  },

  showHelp(on){ $('#helpScreen').classList.toggle('hidden',!on); },

  showTooltip(e,title,rows,desc){
    const el=$('#tooltip');
    el.innerHTML=`<h4 style="color:${e.currentTarget.querySelector('.ti,.si')?.style.color||'var(--teal)'}">${title}</h4>`+
      rows.map(([a,b])=>`<div class="r"><span>${a}</span><span>${b}</span></div>`).join('')+
      (desc?`<div class="ab">${desc}</div>`:'');
    el.classList.remove('hidden');
    const r=e.currentTarget.getBoundingClientRect();
    el.style.left=Math.min(window.innerWidth-280,r.right+8)+'px';
    el.style.top=Math.min(window.innerHeight-180,r.top)+'px';
  },
  hideTooltip(){ $('#tooltip').classList.add('hidden'); },

  toast(msg){
    const el=$('#toast'); el.textContent=msg; el.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer=setTimeout(()=>el.classList.remove('show'),2600);
  },

  processEvents(){
    const g=this.game; if(!g) return;
    for(const ev of g.events){
      if(ev.type==='error') this.toast(ev.data.msg);
      if(ev.type==='build') Audio.play('build');
      if(ev.type==='upgrade') Audio.play('upgrade');
      if(ev.type==='worker') Audio.play('worker');
      if(ev.type==='send') Audio.play('send');
      if(ev.type==='waveStart') Audio.play('wave');
      if(ev.type==='leak'){ Audio.play('leak'); this.toast(`LEAK! ${ev.data.name} reached the Security System. Workers slowed.`); }
      if(ev.type==='send') this.toast(`Send dispatched. Income +${SENDS[ev.data.index].income}.`);
      if(ev.type==='waveEnd'){
        Audio.play('income');
        this.toast(`Wave ${ev.data.wave} cleared! Income +${ev.data.income} minerals.`);
        if(this.game.opts.builderMode==='chaos'||this.game.builderId==='chaos') this.buildTowerButtons();
      }
      if(ev.type==='ping'){
        if(this.mpMode&&this.mp){
          this.mp.pings.push({type:'ring',x:ev.data.x,y:ev.data.y,r:26,time:1.4,color:'#e8b44a'});
          this.mp.pings.push({type:'text',x:ev.data.x,y:ev.data.y-20,text:'PING',color:'#e8b44a',time:0.9,vy:-12});
          if(this.mp.pings.length>40) this.mp.pings.splice(0,this.mp.pings.length-40);
          g.lanes.player.effects.push(...this.mp.pings);
        }
        Audio.play('click');
      }
      if(ev.type==='botTakeover') this.toast(`${ev.data.name} disconnected — bot took over.`);
      if(ev.type==='gameOver') Audio.play(this.matchWin(ev)?'win':'lose');
      if(ev.type==='assist'&&ev.data.side==='player') this.toast('Wave cleared — survivors moved to the assist zone.');
      if(ev.type==='gameOver'){
        this.endShown=true;
        this.finishMatch(this.matchWin(ev));
      }
    }
    g.events.length=0;
  },

  /* ---------------- frame ---------------- */
  loop(ts){
    const dt=Math.min(0.05,(ts-this.last)/1000||0); this.last=ts;
    if(this.replay&&!$('#replayScreen').classList.contains('hidden')) this.stepReplay(dt);
    if(this.game){
      if(this.mpMode){
        this.game.events=[...(this.mp?.snap?.events||[])];
        this.game.chat=this.mp?.snap?.chat||[];
        if(this.mp?.pings.length){
          for(const p of this.mp.pings) p.time-=dt;
          this.mp.pings=this.mp.pings.filter(p=>p.time>0);
        }
      }
      else { this.game.update(dt); this.recorder?.sample(this.game,dt); }
      this.processEvents();
      if(this.mpMode&&!this.endShown&&this.mp?.snap?.over)
        this.finishMatch(this.mp.snap.winner===this.game.self?.team);
      render($('#game'),this.game);
      if(this.game.dhEnabled){
        renderDHMini($('#dhMini'),this.game);
        $('#enemyCanvas').style.display='none';
        $('#enemyCanvas').parentElement.style.display='none';
      } else {
        $('#enemyCanvas').style.display='';
        $('#enemyCanvas').parentElement.style.display='';
        renderEnemy($('#enemyCanvas'),this.game);
      }
      if(Math.floor(ts/120)!==this.lastHud){
        this.lastHud=Math.floor(ts/120);
        this.updateHUD();
        if(this.mpMode) this.renderChat();
      }
    }
    requestAnimationFrame(this.loop);
  }
};

function EconomyRate(g){
  const b=g.board;
  return Math.max(0,b.workers*ECON.gasPerWorker*(1+b.gasLevel*ECON.gasUpgradeBonus)*
    (1+b.speedLevel*ECON.speedPerLevel)*(b.workerSlow>0?0.5:1));
}
