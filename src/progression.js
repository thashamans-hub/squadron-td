/* ============================================================
   Career progression — XP, levels and builder unlocks.
   Unlock levels mirror the archived Squadron TD wiki, with
   prestige-gated builders mapped to high career levels.
   ============================================================ */

export const XP_PER_LEVEL=40;

export const UNLOCKS={
  ghost:1, random:1, custom:1,
  nature:5, elemental:10, beast:15, shadow:20, mechanical:25,
  celestial:30, ghostAlt:35, ancient:40, automaton:45, soul:50,
  sylphy:55, chaos:60
};

const KEY='sqtd-career';

export function loadCareer(){
  try{
    const p=JSON.parse(localStorage.getItem(KEY)||'null');
    if(p&&typeof p.xp==='number') return p;
  }catch{}
  return {xp:0,wins:0,losses:0,games:0};
}

export function saveCareer(p){ try{ localStorage.setItem(KEY,JSON.stringify(p)); }catch{} return p; }

export function levelOf(xp){ return Math.floor(xp/XP_PER_LEVEL)+1; }

export function xpProgress(xp){ const lv=levelOf(xp); return {level:lv,
  into:xp-(lv-1)*XP_PER_LEVEL, need:XP_PER_LEVEL}; }

export function unlockLevel(id){ return UNLOCKS[id]??1; }

export function isUnlocked(id,career,arcade=true){
  if(arcade) return true;
  return levelOf(career.xp)>=unlockLevel(id);
}

export function awardMatch(win,kills=0,nodes=0){
  const p=loadCareer();
  const before=levelOf(p.xp);
  p.xp+=Math.round((win?120:60)+kills*2+nodes*3);
  p.games++;
  if(win) p.wins++; else p.losses++;
  saveCareer(p);
  return {career:p,levelsGained:levelOf(p.xp)-before};
}
