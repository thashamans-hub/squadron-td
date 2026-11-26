/* ============================================================
   Squadron Tower Defense - game data
   Statistics sourced from the archived community wiki (Fandom,
   Namu Wiki) and the current patch notes. Balance is expressed
   in the same scale as the original: tier 1-6 towers, damage /
   armor attributes, gas sends and cumulative income.
   ============================================================ */

export const DAMAGE_TYPES = {
  Normal:   { color: '#d9d9d9', glyph: '◆', mult: { Unarmored:1.5, Light:1,   Armored:1,   Massive:1,   Mechanical:1 } },
  Magic:    { color: '#b07cff', glyph: '✦', mult: { Unarmored:1,   Light:1,   Armored:2,   Massive:0.5, Mechanical:1.25 } },
  Piercing: { color: '#7cf0a0', glyph: '➤', mult: { Unarmored:1,   Light:2,   Armored:0.5, Massive:0.75,Mechanical:1 } },
  Siege:    { color: '#ffb74d', glyph: '✹', mult: { Unarmored:1,   Light:0.5, Armored:1,   Massive:1.5, Mechanical:2 } },
  Chaos:    { color: '#ff5252', glyph: '☠', mult: { Unarmored:1,   Light:1,   Armored:1,   Massive:1,   Mechanical:1 } }
};

export const ARMOR_TYPES = {
  Unarmored: { color:'#c8c8c8', glyph:'○' },
  Light:     { color:'#ffe08a', glyph:'◈' },
  Armored:   { color:'#9ecbff', glyph:'⬢' },
  Massive:   { color:'#ff9d6b', glyph:'⬣' },
  Mechanical:{ color:'#9affd0', glyph:'▣' }
};

export const ATTR_LIST = Object.keys(ARMOR_TYPES);
export const DMG_LIST = Object.keys(DAMAGE_TYPES);

export function damageMultiplier(dmgType, armorType){
  const d = DAMAGE_TYPES[dmgType];
  return d ? (d.mult[armorType] ?? 1) : 1;
}

/* ---------- ability factory ---------- */
function ab(name, desc, type, val, dur, cost, range){
  return { name, desc, type, val, dur, cost, range:range ?? 4 };
}

/* ---------- tower factory ---------- */
function T(name, up, tier, o){
  const base = [
    { hp:100,  dmg:[6,10],   as:1.0, range:4.0, supply:1, cost:25,  energy:0  },
    { hp:260,  dmg:[14,22],  as:1.0, range:4.5, supply:1, cost:65,  energy:10 },
    { hp:520,  dmg:[30,44],  as:1.0, range:5.0, supply:2, cost:110, energy:15 },
    { hp:900,  dmg:[55,78],  as:1.05,range:5.0, supply:2, cost:165, energy:20 },
    { hp:1300, dmg:[90,120], as:1.1, range:5.5, supply:3, cost:230, energy:25 },
    { hp:1900, dmg:[150,200],as:1.1, range:6.0, supply:3, cost:320, energy:30 }
  ][tier-1];
  return Object.assign({
    name, up, tier,
    cost:base.cost, upCost:Math.round(base.cost*1.55),
    hp:base.hp, upHp:Math.round(base.hp*1.75),
    dmg:base.dmg.slice(), upDmg:[Math.round(base.dmg[0]*1.75),Math.round(base.dmg[1]*1.8)],
    as:base.as, range:base.range, supply:base.supply, energy:base.energy,
    dmgType:'Normal', armor:'Light', glyph:'⬟', color:'#5aa9ff',
    ability:null, shape:'ranged'
  }, o||{});
}

/* ============================================================
   BUILDERS
   ============================================================ */
export const BUILDERS = [
{
  id:'ghost', name:'GHOST', glyph:'👻', color:'#7c6cff',
  passive:'Heaven\'s Concealment — 15% chance to evade attacks. Doubled when no allied tower is nearby.',
  flavor:'The Ghost Builder builds magical units that are strong against large groups of enemies. They are also vulnerable to groups of enemies because they do not have enough defence.',
  towers:[
    T('Evil Spirit','Wraith',1,{glyph:'✧',color:'#9d8bff',dmgType:'Magic',armor:'Unarmored',hp:75,upHp:230,
      dmg:[4,6],upDmg:[16,22],as:3.0,range:5.5,upRange:6.5,cost:25,upCost:85,supply:1,energy:6,upEnergy:7,
      ability:ab('Phase Out','15% chance to dodge an attack. Evasion doubles when alone.', 'evade',0.15,0,0,0)}),
    T('Wanderer','Soul of Hero',2,{glyph:'⚔',color:'#b0a2ff',dmgType:'Normal',armor:'Armored',hp:285,upHp:820,
      dmg:[17,20],upDmg:[67,71],as:0.9,range:1,supply:1,cost:50,upCost:100,
      ability:ab('Vicious Strike','20% increased damage taken on the target, stacking.', 'amp',0.2,8,0,1)}),
    T('Welcome','Hell Raiser',3,{glyph:'☄',color:'#ff7b6b',dmgType:'Chaos',armor:'Light',hp:445,upHp:840,
      dmg:[31,31],upDmg:[60,60],as:1.3,range:3.5,cost:105,upCost:150,supply:1,
      ability:ab('Triple Volley','Attacks up to 3 enemies at once.', 'multi',3,0,0,3.5)}),
    T('Outcast','Outlaw',4,{glyph:'❖',color:'#c0a0ff',dmgType:'Normal',armor:'Massive',hp:1040,upHp:1705,
      dmg:[83,90],upDmg:[125,139],as:0.85,range:1,cost:180,upCost:230,supply:2,
      ability:ab('Cloudy Fury','20% chance to evade, +40 damage per evade (stacks 4).', 'evade',0.2,0,0,0)}),
    T('Gravekeeper','Gravedigger',5,{glyph:'⚰',color:'#8fa8ff',dmgType:'Piercing',armor:'Armored',hp:600,upHp:1025,
      dmg:[112,144],upDmg:[220,240],as:1.0,range:6,cost:200,upCost:250,supply:2,
      ability:ab('Despair','Nearby enemies deal 15% less melee and 10% less ranged damage.', 'auraDebuff',0.15,0,0,6.5)}),
    T('Dark Priest','Meridian',6,{glyph:'☾',color:'#a06cff',dmgType:'Magic',armor:'Unarmored',hp:690,upHp:1100,
      dmg:[100,121],upDmg:[193,224],as:0.82,range:7,cost:325,upCost:350,supply:2,energy:20,
      ability:ab('Haunt','Deals 45 damage/s and slows attack & move speed for 8s. Costs 12 energy.','dot',45,8,12,7),
      upgradeAbility:ab('Disaster','Consumes a shield to deal 90 dmg/s and 50% slow for 8s. Explodes on death.','dot',90,8,10,7)})
  ]
},
{
  id:'elemental', name:'ELEMENTAL', glyph:'⚡', color:'#54c8ff',
  passive:'Static Electricity — each attack grants 1.5% damage reduction, up to 10 stacks. At 10 stacks, stun nearby enemies for 2s.',
  flavor:'High damage, low health. The glass cannon. Strong early game and late game.',
  towers:[
    T('Proton','Apostle',1,{glyph:'⚡',color:'#ffe066',dmgType:'Chaos',armor:'Light',hp:100,upHp:560,
      dmg:[13,13],upDmg:[99,100],as:1.25,range:2.5,upRange:3,cost:20,upCost:120,energy:20,
      ability:ab('Energy Catalyst','+400% attack speed for 1 second. Costs 20 energy.','asBuff',4.0,1,20,0)}),
    T('Aqua Spirit','Oceanus',2,{glyph:'≈',color:'#4fc3f7',dmgType:'Normal',armor:'Armored',hp:170,upHp:575,
      dmg:[23,27],upDmg:[49,54],as:0.8,range:3.75,cost:55,upCost:115,energy:10,
      ability:ab('Sprinkle','Consumes 2 energy to hit 1 extra enemy at 50% damage.','multi',2,0,2,3.75),
      upgradeAbility:ab('Rush','Consumes 2 energy to hit 2 extra enemies at 50% damage.','multi',3,0,2,3.75)}),
    T('Patrol Aircraft','Weldtech Relay',3,{glyph:'✈',color:'#7dd3fc',dmgType:'Magic',armor:'Light',hp:335,upHp:920,
      dmg:[36,43],upDmg:[51,60],as:0.9,range:3,cost:80,upCost:150,energy:15,
      ability:ab('Adapt to Order','+33% spell damage taken on target for 4s. Costs 5 energy.','amp',0.33,4,5,3),
      upgradeAbility:ab('Blue Wind','Pulse dealing 15 spell damage every 0.25s in range 6.','aoeDot',15,1,1,6)}),
    T('Clay Monster','Clay Giant',4,{glyph:'⬢',color:'#b98b5e',dmgType:'Normal',armor:'Massive',hp:735,upHp:1440,
      dmg:[75,83],upDmg:[139,159],as:1.3,range:1,cost:130,upCost:170,energy:50,
      ability:ab('Mud Upper','Attackers are slowed 60% for 6s (3 stacks).','slowOnHit',0.6,6,0,1),
      upgradeAbility:ab('Hard Shell','1% less damage taken per energy.','dr',0.01,0,0,0)}),
    T('Devotee','Savior',5,{glyph:'✚',color:'#8be9fd',dmgType:'Magic',armor:'Light',hp:670,upHp:1085,
      dmg:[67,83],upDmg:[119,125],as:1.0,range:5.5,cost:200,upCost:260,energy:15,
      ability:ab('Energy Blast','Each attack costs 3 energy for +65 spell damage.','blast',65,0,3,5.5),
      upgradeAbility:ab('Magic Amplification','Nearby allies regenerate +1 energy/s (2 stacks).','auraEnergy',1,0,0,6)}),
    T('Dark Seer','Fenix',6,{glyph:'☀',color:'#ffd166',dmgType:'Magic',armor:'Armored',hp:1050,upHp:1700,
      dmg:[127,140],upDmg:[127,272],as:1.0,range:2,cost:345,upCost:400,energy:20,
      ability:ab('Energy Shield','70% damage reduction on hits over 30 damage for 2 energy.','dr',0.7,0.5,2,0),
      upgradeAbility:ab('Energy Frenzy','Each attack deals 40 additional damage.','blast',40,0,0,2)})
  ]
},
{
  id:'beast', name:'BEAST', glyph:'🐾', color:'#a3d96b',
  passive:'Primal Feast — killing an enemy heals you for 2% of its max health per second for 12 seconds.',
  flavor:'Low damage, high health. Strong buffs and debuffs. Strong early and mid game.',
  towers:[
    T('Zergling Warrior','Zergling Beast',1,{glyph:'❰',color:'#b6e26b',dmgType:'Normal',armor:'Light',hp:55,upHp:430,
      dmg:[6,7],upDmg:[20,24],as:1.2,range:1,cost:10,upCost:80,supply:0.5,
      ability:ab('Wound','-50% move speed, -25% attack speed for 2s.','slow',0.5,2,0,1),
      upgradeAbility:ab('Deep Wound','-70% move, -40% attack speed and 10 dmg/s for 10s.','dot',10,10,0,1)}),
    T('Gore','Medusa',2,{glyph:'☣',color:'#8fd45a',dmgType:'Magic',armor:'Light',hp:325,upHp:820,
      dmg:[23,27],upDmg:[43,50],as:1.1,range:3,cost:70,upCost:125,
      ability:ab('Poison Sac','-25% move, -15% attack speed, 3 dmg/s for 5s.','dot',3,5,0,3),
      upgradeAbility:ab('Poison Spray','-35% move, -25% attack speed, 11 dmg/s. Spreads to 3.','dot',11,5,0,3)}),
    T('Roach Fighter','Roach Champion',3,{glyph:'⬟',color:'#79b84f',dmgType:'Normal',armor:'Armored',hp:500,upHp:890,
      dmg:[69,73],upDmg:[120,132],as:1.49,range:4.25,cost:105,upCost:145,
      ability:ab('Adrenaline Boost','+18% attack speed for self and 3 allies.','auraAs',0.18,0,0,4)}),
    T('Grizzly','Greymane',4,{glyph:'🐻',color:'#c99a63',dmgType:'Siege',armor:'Massive',hp:995,upHp:1585,
      dmg:[99,117],upDmg:[161,179],as:1.2,range:1,cost:180,upCost:205,
      ability:ab('Battle Roar','+9% attack power to nearby allies (3 stacks).','auraDmg',0.09,0,0,5),
      upgradeAbility:ab('Reflective Shell','25% chance to reflect ranged attacks.','reflect',0.25,0,0,0)}),
    T('Swarm Host','Primal Host',5,{glyph:'✺',color:'#9ecb56',dmgType:'Normal',armor:'Massive',hp:1360,upHp:2930,
      dmg:[141,157],upDmg:[98,99],as:1.5,range:1,cost:265,upCost:320,supply:2,
      ability:ab('Spiral Cut','Each attack deals 40% damage in a small area.','splash',0.4,0,0,1),
      upgradeAbility:ab('Emerald Flame','Every third attack deals 300 spell damage in an area.','blast',300,0,0,1)}),
    T('Dragon Egg','Dragon Aspect',6,{glyph:'🐉',color:'#e05a3c',dmgType:'Chaos',armor:'Massive',hp:2200,upHp:3600,
      dmg:[180,210],upDmg:[240,280],as:1.2,range:3.5,cost:290,upCost:340,supply:3,
      ability:ab('Emerald Breath','Attacks splash in a wide cone.','splash',0.5,0,0,3.5)})
  ]
},
{
  id:'mechanical', name:'MECHANICAL', glyph:'⚙', color:'#f0a44a',
  passive:'Overclock — when a nearby ally drops below 50% health, gain a stacking attack damage buff.',
  flavor:'Durable ranged machines. Reliable damage with area denial and stunning attacks.',
  towers:[
    T('Peewee','Goliath',1,{glyph:'▣',color:'#e8a93c',dmgType:'Piercing',armor:'Mechanical',hp:120,upHp:330,
      dmg:[8,12],upDmg:[22,28],as:1.4,range:4,cost:25,upCost:80}),
    T('Vanguard','Neotank',2,{glyph:'▤',color:'#f5b942',dmgType:'Siege',armor:'Mechanical',hp:400,upHp:900,
      dmg:[28,38],upDmg:[65,80],as:1,range:4.5,cost:70,upCost:140}),
    T('Weldtech','Weldtech Relay',3,{glyph:'⌁',color:'#ffcc66',dmgType:'Piercing',armor:'Mechanical',hp:620,upHp:1150,
      dmg:[45,60],upDmg:[95,115],as:1.1,range:5,cost:115,upCost:170,
      ability:ab('Overcharge','+25% attack damage to nearby allies.','auraDmg',0.25,0,0,5)}),
    T('SAVAGER','Executioner',4,{glyph:'⚒',color:'#ff9f43',dmgType:'Normal',armor:'Mechanical',hp:950,upHp:1600,
      dmg:[80,105],upDmg:[150,180],as:1,range:4.5,cost:170,upCost:230,
      ability:ab('Stunning Blow','Every 4th attack stuns for 1 second.','stun',1,1,0,4.5)}),
    T('Gravity Tank','Gravlance',5,{glyph:'◉',color:'#ffd08a',dmgType:'Siege',armor:'Mechanical',hp:1400,upHp:2200,
      dmg:[120,150],upDmg:[200,240],as:0.9,range:6,cost:240,upCost:300,
      ability:ab('Grav Lance','Splash damage in a small area.','splash',0.4,0,0,6)}),
    T('Dreadnought','Obliterator',6,{glyph:'⛨',color:'#ffe0a3',dmgType:'Chaos',armor:'Mechanical',hp:2100,upHp:3400,
      dmg:[190,240],upDmg:[260,330],as:0.9,range:5.5,cost:330,upCost:390,supply:4,
      ability:ab('Missile Barrage','Periodic area damage around target.','splash',0.6,0,0,5.5)})
  ]
},
{
  id:'nature', name:'NATURE', glyph:'🌿', color:'#63d47b',
  passive:'Growth — nearby allied towers slowly regenerate health over time.',
  flavor:'Nature towers are durable, regenerative and excel at long fights and supporting the front line.',
  towers:[
    T('Sprite','Meliai',1,{glyph:'❀',color:'#88e39a',dmgType:'Magic',armor:'Unarmored',hp:110,upHp:300,
      dmg:[7,11],upDmg:[20,26],as:1.2,range:4,cost:25,upCost:75}),
    T('Tree of Life','Tree of Knowledge',2,{glyph:'♣',color:'#6fd47f',dmgType:'Normal',armor:'Massive',hp:420,upHp:980,
      dmg:[20,28],upDmg:[55,70],as:0.9,range:3,cost:70,upCost:130,
      ability:ab('Regeneration','Heal nearby allies for 1% max health per second.','auraHeal',0.01,0,0,4)}),
    T('Ranger','Prophet',3,{glyph:'➶',color:'#a7e86b',dmgType:'Piercing',armor:'Light',hp:480,upHp:1000,
      dmg:[42,55],upDmg:[90,110],as:1.05,range:6,cost:110,upCost:165}),
    T('Ent','Ancient',4,{glyph:'♠',color:'#5caa5e',dmgType:'Siege',armor:'Massive',hp:1100,upHp:1900,
      dmg:[85,110],upDmg:[150,190],as:1.0,range:1,cost:180,upCost:235,
      ability:ab('Root','Slow enemies by 30% for 3 seconds.','slow',0.3,3,0,1)}),
    T('Naga','Sea Serpent',5,{glyph:'♒',color:'#66c9c0',dmgType:'Magic',armor:'Light',hp:1250,upHp:2100,
      dmg:[110,140],upDmg:[190,230],as:1.0,range:5.5,cost:235,upCost:295,
      ability:ab('Tidal Bolt','Splash damage on impact.','splash',0.5,0,0,5.5)}),
    T('Yggdrasil','Tree of Time',6,{glyph:'🌳',color:'#8ce07a',dmgType:'Chaos',armor:'Massive',hp:2400,upHp:4000,
      dmg:[170,220],upDmg:[250,320],as:1.0,range:5,cost:320,upCost:390,supply:4,
      ability:ab('World Tree Aura','Nearby allies +20% attack speed and regeneration.','auraAs',0.2,0,0,6)})
  ]
},
{
  id:'shadow', name:'SHADOW', glyph:'🌑', color:'#a06ce0',
  passive:'Necromancy — a fallen ally has a chance to rise as a Skeleton Warrior.',
  flavor:'Shadow units revive from death, corrupt enemies and amplify the strongest ally.',
  towers:[
    T('Bone Warrior','Skeleton Miner',1,{glyph:'☠',color:'#b8a4d8',dmgType:'Normal',armor:'Light',hp:80,upHp:260,
      dmg:[8,11],upDmg:[22,28],as:1,range:1,cost:20,upCost:70,
      ability:ab('Lifesteal','Heal for 20% of damage dealt.','lifesteal',0.2,0,0,1)}),
    T('Carrion Spitter','Darkthorn',2,{glyph:'✵',color:'#9b6cd8',dmgType:'Magic',armor:'Unarmored',hp:300,upHp:750,
      dmg:[25,32],upDmg:[58,72],as:1.1,range:4,cost:70,upCost:130,
      ability:ab('Corruption','-20% attack speed on target.','slowAs',0.2,5,0,4)}),
    T('Gateguard','Harbinger',3,{glyph:'⬟',color:'#8f7ac9',dmgType:'Piercing',armor:'Armored',hp:620,upHp:1200,
      dmg:[50,65],upDmg:[100,120],as:1,range:1,cost:115,upCost:170}),
    T('Bone Overseer','Spirit Guardian',4,{glyph:'⚑',color:'#c3a6f0',dmgType:'Normal',armor:'Massive',hp:900,upHp:1550,
      dmg:[75,95],upDmg:[140,170],as:1,range:5,cost:175,upCost:230,
      ability:ab('Soul Link','Nearby allies gain +10% max health.','auraHp',0.1,0,0,5)}),
    T('Nightmare','Doppelganger',5,{glyph:'◈',color:'#a06ce0',dmgType:'Chaos',armor:'Light',hp:800,upHp:1400,
      dmg:[130,160],upDmg:[210,250],as:0.6,range:1,cost:230,upCost:290,
      ability:ab('Shadow Step','20% chance to evade an attack.','evade',0.2,0,0,0)}),
    T('Lord of Death','Skeletor',6,{glyph:'☩',color:'#7b49b5',dmgType:'Magic',armor:'Armored',hp:1800,upHp:2900,
      dmg:[160,200],upDmg:[230,280],as:0.9,range:5,cost:320,upCost:380,supply:4,
      ability:ab('Necromancy','Summon a Skeleton on each kill.','summon',1,20,0,5)})
  ]
},
{
  id:'celestial', name:'CELESTIAL', glyph:'✧', color:'#ffd76b',
  passive:'Divine Favor — all allied towers gain +5% damage for each Celestial tower nearby.',
  flavor:'Radiant towers with area damage and powerful auras. Fragile but devastating in numbers.',
  towers:[
    T('Cherub','Seraphim',1,{glyph:'✦',color:'#ffe9a8',dmgType:'Magic',armor:'Light',hp:90,upHp:280,
      dmg:[9,13],upDmg:[24,30],as:1.1,range:4,cost:25,upCost:80}),
    T('Saint','Adept',2,{glyph:'✧',color:'#fff0b8',dmgType:'Magic',armor:'Armored',hp:300,upHp:760,
      dmg:[24,32],upDmg:[58,72],as:1,range:4,cost:70,upCost:130,
      ability:ab('Holy Nova','Area damage around target.','splash',0.4,0,0,4)}),
    T('Templar','Archangel',3,{glyph:'⚜',color:'#ffe27a',dmgType:'Piercing',armor:'Armored',hp:560,upHp:1150,
      dmg:[48,62],upDmg:[100,120],as:1.1,range:5,cost:115,upCost:170}),
    T('Celestian','Theos',4,{glyph:'☼',color:'#ffcf5c',dmgType:'Normal',armor:'Massive',hp:950,upHp:1650,
      dmg:[85,110],upDmg:[150,185],as:1,range:1,cost:175,upCost:230,
      ability:ab('Blessed','+15% attack speed to nearby allies.','auraAs',0.15,0,0,5)}),
    T('Prophet','Archangel',5,{glyph:'✺',color:'#ffe999',dmgType:'Magic',armor:'Light',hp:1150,upHp:1950,
      dmg:[115,145],upDmg:[195,235],as:1.05,range:6,cost:235,upCost:295,
      ability:ab('Smite','+25% spell damage taken by target.','amp',0.25,4,0,6)}),
    T('Deity','Zeus',6,{glyph:'⚡',color:'#fff3c4',dmgType:'Chaos',armor:'Armored',hp:2000,upHp:3300,
      dmg:[175,220],upDmg:[250,320],as:1,range:6,cost:330,upCost:390,supply:4,
      ability:ab('Thunderstorm','Periodic area damage around target.','splash',0.5,0,0,6)})
  ]
},
{
  id:'ancient', name:'ANCIENT', glyph:'🛡', color:'#7fd4dd',
  passive:'Spectral Shield — killing an enemy grants a shield equal to 16% of the enemy\'s max health.',
  flavor:'The Ancient Builder uses shields and support auras to create near-unbreakable front lines.',
  towers:[
    T('Sentinel','Protector',1,{glyph:'◇',color:'#8ee6e0',dmgType:'Normal',armor:'Light',hp:110,upHp:600,
      dmg:[8,12],upDmg:[26,32],as:1.2,range:2,cost:25,upCost:112,
      ability:ab('Swiftness Aura','+25% attack speed and +40% move speed to nearby allies.','auraAs',0.25,0,0,5)}),
    T('Encoder','Encrypter',2,{glyph:'⌗',color:'#6fd0e6',dmgType:'Magic',armor:'Unarmored',hp:260,upHp:650,
      dmg:[26,34],upDmg:[55,68],as:1.1,range:5,cost:70,upCost:125,energy:20,
      ability:ab('Matrix Shield','Nullify the next attack on an ally. Costs 4 energy.','shield',1,3,4,6)}),
    T('Magnetosphere','Prismatic Resonator',3,{glyph:'◌',color:'#8fd8ff',dmgType:'Magic',armor:'Armored',hp:600,upHp:1200,
      dmg:[48,62],upDmg:[95,115],as:1,range:5.5,cost:115,upCost:170,
      ability:ab('Shield Boost','+45 max shield and +1% shield regen to nearby allies.','auraShield',45,0,0,6)}),
    T('Heir','Archives',4,{glyph:'♜',color:'#7fc9e0',dmgType:'Normal',armor:'Massive',hp:900,upHp:1500,
      dmg:[75,95],upDmg:[140,170],as:1,range:5,cost:175,upCost:230,
      ability:ab('Archive','Restore 24 + 8% shield every 8 seconds.','auraShield',24,8,0,5)}),
    T('Warden','Elite Warden',5,{glyph:'▦',color:'#6eb8d8',dmgType:'Siege',armor:'Armored',hp:1300,upHp:2200,
      dmg:[115,145],upDmg:[190,230],as:1,range:1,cost:235,upCost:295,
      ability:ab('Stun Aura','Stun nearby enemies for 0.75s.','stun',0.75,1,0,1)}),
    T('Matriarch','Elder',6,{glyph:'✹',color:'#a9e8f0',dmgType:'Chaos',armor:'Massive',hp:2100,upHp:3600,
      dmg:[165,210],upDmg:[250,310],as:1,range:5,cost:320,upCost:390,supply:5,
      ability:ab('Ancient Will','+16% attack speed and +24 damage to nearby allies.','auraDmg',24,0,0,6)})
  ]
},
{
  id:'automaton', name:'AUTOMATON', glyph:'🔧', color:'#ff8f6b',
  passive:'Machines gain +1% damage per 10 energy stored.',
  flavor:'Automaton towers are precise, long-ranged war machines that scale with energy reserves.',
  towers:[
    T('CAR-BN Prototype','Brawler',1,{glyph:'▥',color:'#ff9f7a',dmgType:'Normal',armor:'Mechanical',hp:130,upHp:350,
      dmg:[9,13],upDmg:[25,32],as:1.3,range:4,cost:25,upCost:80}),
    T('BR-14N','Missile Barrage',2,{glyph:'✹',color:'#ffb08a',dmgType:'Siege',armor:'Mechanical',hp:380,upHp:880,
      dmg:[28,38],upDmg:[65,80],as:1,range:5,cost:70,upCost:140,
      ability:ab('Barrage','Splash damage on impact.','splash',0.4,0,0,5)}),
    T('KR-OLK','Laser Battery',3,{glyph:'⌁',color:'#ffc19e',dmgType:'Magic',armor:'Mechanical',hp:600,upHp:1150,
      dmg:[50,65],upDmg:[100,120],as:1.2,range:6,cost:115,upCost:170}),
    T('ST-D4T4','Android',4,{glyph:'◨',color:'#ff9d6b',dmgType:'Piercing',armor:'Mechanical',hp:900,upHp:1550,
      dmg:[82,105],upDmg:[150,180],as:1,range:5,cost:175,upCost:230,
      ability:ab('Stunning Blow','Stun target for 0.75s.','stun',0.75,1,0,5)}),
    T('UL-WNG','Gravlance',5,{glyph:'◉',color:'#ffab85',dmgType:'Siege',armor:'Mechanical',hp:1300,upHp:2100,
      dmg:[120,150],upDmg:[200,240],as:0.9,range:6.5,cost:240,upCost:300}),
    T('Doomsday Machine','Asimov',6,{glyph:'☢',color:'#ff7a52',dmgType:'Chaos',armor:'Mechanical',hp:2300,upHp:3800,
      dmg:[185,235],upDmg:[260,340],as:0.9,range:6,cost:340,upCost:400,supply:4,
      ability:ab('Annihilation','Large area damage burst.','splash',0.7,0,0,6)})
  ]
},
{
  id:'soul', name:'SOUL', glyph:'🔮', color:'#d16be0',
  passive:'Soul Harvest — each kill grants a stack of +2% damage, up to 25 stacks.',
  flavor:'Soul units drain life, grow stronger as the battle continues and unleash powerful spells.',
  towers:[
    T('Spirit','Wisp',1,{glyph:'◌',color:'#e08ce8',dmgType:'Magic',armor:'Unarmored',hp:100,upHp:290,
      dmg:[8,12],upDmg:[24,30],as:1.1,range:4,cost:25,upCost:80}),
    T('Forsaken One','Fallen',2,{glyph:'◍',color:'#c96bd8',dmgType:'Normal',armor:'Light',hp:320,upHp:780,
      dmg:[26,34],upDmg:[60,74],as:1,range:3.5,cost:70,upCost:130,
      ability:ab('Soul Drain','Heal for 30% of damage dealt.','lifesteal',0.3,0,0,3.5)}),
    T('Harpy','Violet',3,{glyph:'✧',color:'#d98cf0',dmgType:'Magic',armor:'Unarmored',hp:520,upHp:1080,
      dmg:[48,62],upDmg:[98,118],as:1.1,range:5,cost:115,upCost:170}),
    T('Diablo','Halfbreed',4,{glyph:'♨',color:'#c45bd0',dmgType:'Chaos',armor:'Massive',hp:950,upHp:1650,
      dmg:[85,110],upDmg:[155,185],as:1,range:1,cost:175,upCost:230,
      ability:ab('Life Tap','Convert 25% of damage dealt to health.','lifesteal',0.25,0,0,1)}),
    T('Phantom','Mercurial',5,{glyph:'◐',color:'#b06ce0',dmgType:'Magic',armor:'Light',hp:1050,upHp:1800,
      dmg:[115,145],upDmg:[195,235],as:1.05,range:6,cost:235,upCost:295,
      ability:ab('Soul Flash','Instant burst of magic damage.','blast',120,0,6,6)}),
    T('Keeper of Souls','Hades',6,{glyph:'☥',color:'#e06be0',dmgType:'Chaos',armor:'Armored',hp:2200,upHp:3700,
      dmg:[170,215],upDmg:[250,320],as:1,range:5,cost:330,upCost:390,supply:4,
      ability:ab('Soul Storm','Periodic area damage around target.','splash',0.55,0,0,5)})
  ]
},
{
  id:'sylphy', name:'SYLPHY', glyph:'🌸', color:'#8fe6d0',
  passive:'Aptitude — nearby allies gain +5% move speed per stack.',
  flavor:'Sylphy uses elegant, fast attacks and layered buffs to overwhelm enemies with tempo.',
  towers:[
    T('Violet','Basilisk',1,{glyph:'✿',color:'#a8eddb',dmgType:'Normal',armor:'Light',hp:95,upHp:280,
      dmg:[8,12],upDmg:[24,30],as:1.4,range:4,cost:25,upCost:80}),
    T('Ranger','Meliai',2,{glyph:'➶',color:'#8fe6d0',dmgType:'Piercing',armor:'Unarmored',hp:300,upHp:750,
      dmg:[25,33],upDmg:[58,72],as:1.2,range:5,cost:70,upCost:130}),
    T('Composer','Crescendo',3,{glyph:'♫',color:'#a0e8c8',dmgType:'Normal',armor:'Light',hp:520,upHp:1080,
      dmg:[46,58],upDmg:[95,115],as:1.1,range:4,cost:115,upCost:170,
      ability:ab('Unison','+8% attack speed per stack to nearby allies.','auraAs',0.08,0,0,4)}),
    T('Alto','Auror',4,{glyph:'♪',color:'#7fdcc4',dmgType:'Magic',armor:'Armored',hp:880,upHp:1500,
      dmg:[78,100],upDmg:[145,175],as:1,range:5.5,cost:175,upCost:230,
      ability:ab('Fermata','Area damage burst with large radius.','splash',0.5,0,0,5.5)}),
    T('Soprano','Sylphy',5,{glyph:'✾',color:'#b4f0dc',dmgType:'Magic',armor:'Light',hp:1150,upHp:1950,
      dmg:[110,140],upDmg:[190,230],as:1.1,range:6,cost:235,upCost:295,
      ability:ab('Tempo','+20% attack speed to self and nearby allies.','auraAs',0.2,0,0,6)}),
    T('Maestro','Conductor',6,{glyph:'❋',color:'#8fe6d0',dmgType:'Chaos',armor:'Massive',hp:2100,upHp:3500,
      dmg:[165,210],upDmg:[245,310],as:1.05,range:6,cost:320,upCost:390,supply:4,
      ability:ab('Finale','Massive area damage burst.','splash',0.6,0,0,6)})
  ]
},
{
  id:'chaos', name:'CHAOS', glyph:'🌀', color:'#ff6bd6',
  passive:'Chaos — builder changes randomly every wave. No builder passive.',
  flavor:'Randomized towers every round. High risk, high reward, infinite variety.',
  towers:[
    T('Chaotic Spark','Rift Bolt',1,{glyph:'✴',color:'#ff8fe0',dmgType:'Chaos',armor:'Light',hp:105,upHp:300,
      dmg:[9,14],upDmg:[26,34],as:1.2,range:4,cost:25,upCost:80}),
    T('Voidling','Void Beast',2,{glyph:'◈',color:'#e86bd0',dmgType:'Magic',armor:'Unarmored',hp:340,upHp:800,
      dmg:[26,34],upDmg:[60,75],as:1.1,range:3.5,cost:70,upCost:130}),
    T('Rift Walker','Rift Lord',3,{glyph:'⌁',color:'#ff7bd0',dmgType:'Piercing',armor:'Armored',hp:580,upHp:1200,
      dmg:[48,62],upDmg:[100,122],as:1.1,range:5,cost:115,upCost:170,
      ability:ab('Phase Step','20% chance to evade attacks.','evade',0.2,0,0,0)}),
    T('Aberration','Tastelope',4,{glyph:'☣',color:'#d46bff',dmgType:'Normal',armor:'Massive',hp:920,upHp:1600,
      dmg:[82,105],upDmg:[150,180],as:1,range:1,cost:175,upCost:230,
      ability:ab('Wild Swing','Splash damage on attack.','splash',0.4,0,0,1)}),
    T('Void Colossus','Leviathan',5,{glyph:'✹',color:'#b06bff',dmgType:'Siege',armor:'Massive',hp:1350,upHp:2200,
      dmg:[118,150],upDmg:[195,235],as:0.95,range:5.5,cost:240,upCost:300,
      ability:ab('Shrapnel Shock','Stacking 5% damage taken on enemies.','amp',0.05,8,0,5.5)}),
    T('Pride','Augustgrad',6,{glyph:'☀',color:'#ff6b8f',dmgType:'Chaos',armor:'Armored',hp:2250,upHp:3800,
      dmg:[175,225],upDmg:[250,330],as:1,range:5,cost:330,upCost:400,supply:4,
      ability:ab('Overcharged Armaments','+3% damage per stored energy.','blast',60,0,4,5)})
  ]
},
{
  id:'custom', name:'CUSTOM', glyph:'✚', color:'#e8b44a',
  passive:'Custom — choose towers from any unlocked builder. No builder passive.',
  flavor:'A flexible builder. Mix towers from every builder to cover all damage and armor types.',
  towers:[
    T('Evil Spirit','Wraith',1,{glyph:'✧',color:'#9d8bff',dmgType:'Magic',armor:'Unarmored',hp:75,upHp:230,
      dmg:[4,6],upDmg:[16,22],as:3,range:5.5,cost:25,upCost:85}),
    T('Zergling Warrior','Zergling Beast',2,{glyph:'❰',color:'#b6e26b',dmgType:'Normal',armor:'Light',hp:55,upHp:430,
      dmg:[6,7],upDmg:[20,24],as:1.2,range:1,cost:10,upCost:80,supply:0.5}),
    T('Proton','Apostle',3,{glyph:'⚡',color:'#ffe066',dmgType:'Chaos',armor:'Light',hp:100,upHp:560,
      dmg:[13,13],upDmg:[99,100],as:1.25,range:2.5,cost:20,upCost:120,energy:20,
      ability:ab('Energy Catalyst','+400% attack speed for 1 second.','asBuff',4,1,20,0)}),
    T('Gore','Medusa',4,{glyph:'☣',color:'#8fd45a',dmgType:'Magic',armor:'Light',hp:325,upHp:820,
      dmg:[23,27],upDmg:[43,50],as:1.1,range:3,cost:70,upCost:125}),
    T('Sentinel','Protector',5,{glyph:'◇',color:'#8ee6e0',dmgType:'Normal',armor:'Light',hp:110,upHp:600,
      dmg:[8,12],upDmg:[26,32],as:1.2,range:2,cost:25,upCost:112,
      ability:ab('Swiftness Aura','+25% attack speed to nearby allies.','auraAs',0.25,0,0,5)}),
    T('Dark Priest','Meridian',6,{glyph:'☾',color:'#a06cff',dmgType:'Magic',armor:'Unarmored',hp:690,upHp:1100,
      dmg:[100,121],upDmg:[193,224],as:0.82,range:7,cost:325,upCost:350,supply:2,energy:20,
      ability:ab('Haunt','45 dmg/s and slow for 8s. Costs 12 energy.','dot',45,8,12,7)})
  ]
}
];

export function getBuilder(id){ return BUILDERS.find(b=>b.id===id) || BUILDERS[0]; }

/* ============================================================
   WAVES 1-31 (from the archived creep table)
   ============================================================ */
const WAVE_RAW = [
  ['Fat Zergling',12,30,'Piercing','Unarmored',3,13],
  ['Lava Crawler',15,35,'Normal','Unarmored',4,15],
  ['Space Cow',15,50,'Normal','Light',4,17],
  ['Marine',12,70,'Piercing','Massive',5,18],
  ['Hoverlord',12,100,'Magic','Light',5,20],
  ['Roach',12,125,'Siege','Mechanical',6,22],
  ['Zealot',10,195,'Piercing','Light',6,23],
  ['Reaper',12,155,'Magic','Armored',7,25],
  ['Exotic',15,175,'Normal','Massive',6,27],
  ['Infestor',1,3000,'Chaos','Light',51,28],
  ['Scantapede',18,170,'Siege','Mechanical',6,30],
  ['Hydralisk',15,210,'Piercing','Armored',5,32],
  ['Broodlord',15,285,'Magic','Light',8,33],
  ['Immortal',8,640,'Normal','Armored',9,35],
  ['Lurker',12,420,'Normal','Massive',9,37],
  ['Helion',15,335,'Magic','Light',9,38],
  ['Marauder',12,580,'Siege','Mechanical',10,40],
  ['Corrupter',15,500,'Magic','Armored',10,42],
  ['Lyote',12,675,'Piercing','Light',11,43],
  ['Fatty',1,7100,'Chaos','Massive',60,45],
  ['Feederling',12,755,'Piercing','Light',12,47],
  ['Aberration',16,645,'Normal','Mechanical',11,48],
  ['ARES',12,905,'Siege','Massive',11,50],
  ['High Templar',12,800,'Magic','Armored',11,52],
  ['Hybrid',18,715,'Piercing','Light',9,53],
  ['Kerrigan',12,1130,'Normal','Massive',12,55],
  ['Predator',12,1190,'Normal','Armored',12,57],
  ['Preserver',6,2330,'Piercing','Mechanical',23,58],
  ['Zukar',10,1400,'Magic','Massive',14,60],
  ['Brutalisk',1,17055,'Chaos','Light',80,62],
  ['Terratron',6,6000,'Chaos','Unarmored',30,0]
];

export const WAVES = WAVE_RAW.map((w,i)=>({
  num:i+1, name:w[0], count:w[1], hp:w[2], dmgType:w[3], armor:w[4], bounty:w[5], bonus:w[6],
  boss:i===9||i===19||i===29||i===30,
  speed:i===9||i===19||i===29?0.55:1,
  dr: i<10?0.15: i<16?0.20: Math.min(0.55,0.20+(i-15)*0.025),
  glyph:i===9?'☣':i===19?'⬤':i===29?'☠':i===30?'◈':['●','◆','▲','⬟','✦'][i%5],
  color:i===9?'#b07cff':i===19?'#ff5b5b':i===29?'#ff3d6b':i===30?'#ffb74d':['#e8a04a','#d98b5a','#8fd8a0','#9ecbff','#c9a4ff'][i%5]
}));

/* ============================================================
   SEND UNITS (gas -> income + unit in enemy lane)
   ============================================================ */
export const SENDS = [
  { name:'Zergling',   glyph:'❰', gas:10,  income:2,  hp:45,   dmg:[5,7],   as:1.2, range:1,   dmgType:'Normal', armor:'Light', count:3, color:'#b6e26b' },
  { name:'Marine',     glyph:'▣', gas:15,  income:3,  hp:80,   dmg:[9,13],  as:1.4, range:4.5, dmgType:'Piercing',armor:'Light', count:2, color:'#9ecbff' },
  { name:'Goliath',    glyph:'▤', gas:30,  income:5,  hp:180,  dmg:[18,24], as:1.2, range:5,   dmgType:'Piercing',armor:'Mechanical',count:2, color:'#f0a44a' },
  { name:'Zealot',     glyph:'✚', gas:35,  income:5,  hp:260,  dmg:[22,30], as:1.0, range:1,   dmgType:'Normal', armor:'Armored',count:2, color:'#8be9fd' },
  { name:'Immortal',   glyph:'⬢', gas:60,  income:8,  hp:520,  dmg:[42,55], as:1.0, range:5,   dmgType:'Normal', armor:'Armored',count:1, color:'#b07cff', ability:{type:'dr',val:0.4,dur:0} },
  { name:'Banshee',    glyph:'✈', gas:70,  income:9,  hp:300,  dmg:[40,52], as:1.1, range:6,   dmgType:'Magic', armor:'Light', count:2, color:'#7dd3fc' },
  { name:'Colossus',   glyph:'♜', gas:95,  income:12, hp:720,  dmg:[55,70], as:1.0, range:6.5, dmgType:'Siege', armor:'Massive',count:1, color:'#ff9d6b', ability:{type:'splash',val:0.5} },
  { name:'Ultralisk',  glyph:'⬣', gas:120, income:15, hp:1400, dmg:[90,115],as:1.1, range:1,   dmgType:'Chaos', armor:'Massive',count:1, color:'#ff5b5b' },
  { name:'Thunderbird',glyph:'✹', gas:150, income:18, hp:1000, dmg:[110,140],as:0.9, range:6,  dmgType:'Siege', armor:'Mechanical',count:1, color:'#ffd166' },
  { name:'Leviathan',  glyph:'☠', gas:200, income:24, hp:2400, dmg:[160,200],as:0.9,range:5.5,dmgType:'Chaos', armor:'Massive',count:1, color:'#b06bff', ability:{type:'splash',val:0.4} }
];

/* ============================================================
   ECONOMY CONSTANTS
   ============================================================ */
export const ECON = {
  startMinerals:300, startGas:0, startIncome:0,
  startSupply:10, maxSupply:40,
  workerBaseCost:20, workerCostStep:5,
  gasPerWorker:0.65, speedPerLevel:0.22,
  gasUpgradeCost:45, gasUpgradeStep:35, gasUpgradeBonus:0.3,
  speedUpgradeCost:60, speedUpgradeStep:50,
  supplyUpgradeCost:70, supplyUpgradeStep:40, supplyPerUpgrade:3,
  ssUpgradeCost:120, ssUpgradeStep:100, ssUpgradeHp:600,
  ssBaseHp:3000, enemySsBaseHp:3000,
  buildTime:30, buildTimeMin:12,
  sellRefund:0.5
};

/* ============================================================
   TARGETING PRIORITIES  (F5 in the original)
   ============================================================ */
export const TARGETING_MODES = [
  { id:'closest',  name:'Closest',      glyph:'◎', desc:'Attack the nearest hostile.' },
  { id:'lowestHp', name:'Lowest HP',    glyph:'▽', desc:'Finish off weakened targets.' },
  { id:'highestHp',name:'Highest HP',   glyph:'△', desc:'Focus the toughest target.' },
  { id:'lowestPct',name:'Lowest HP %',  glyph:'◈', desc:'Prioritise targets closest to death.' },
  { id:'strongest',name:'Most Dangerous',glyph:'⚡',desc:'Prioritise highest attack damage.' }
];

/* ============================================================
   MUTATORS  (based on the live v13.x patch notes)
   ============================================================ */
export const MUTATORS = [
  { id:'none',        name:'CLASSIC',        glyph:'◇', desc:'No mutators. Pure Squadron TD.', cost:0 },
  { id:'glass',       name:'GLASS CANNON',   glyph:'◈', desc:'All towers deal +25% damage but have -35% health.', cost:1 },
  { id:'capitalism',  name:'CAPITALISM',     glyph:'$', desc:'Send cooldown halved, all sends cost 20% less gas.', cost:1 },
  { id:'miniboss',    name:'MINI BOSSES',    glyph:'☠', desc:'Extra bosses every 5th wave with spell immunity.', cost:1 },
  { id:'shared',      name:'SHARED VISION',  glyph:'◉', desc:'Enemy lane is fully revealed and you see their sends early.', cost:0 },
  { id:'bonanza',     name:'GAS BONANZA',    glyph:'≈', desc:'Workers produce +50% gas, but creeps have +15% health.', cost:1 },
  { id:'overdrive',   name:'OVERDRIVE',      glyph:'⚡', desc:'All attack speeds +20%, build phase 5s shorter.', cost:1 }
];

/* ============================================================
   DIFFICULTY PRESETS
   ============================================================ */
export const DIFFICULTIES = [
  { id:'casual', name:'CASUAL',  hp:0.8, dmg:0.8, ai:0.6, desc:'Forgiving waves, passive enemy.' },
  { id:'normal', name:'NORMAL',  hp:1,   dmg:1,   ai:1,   desc:'The standard Squadron TD experience.' },
  { id:'hard',   name:'HARD',    hp:1.3, dmg:1.25,ai:1.5, desc:'Tougher creeps and aggressive enemy sends.' },
  { id:'brutal', name:'BRUTAL',  hp:1.7, dmg:1.5, ai:2.2, desc:'Only for veteran commanders.' }
];

