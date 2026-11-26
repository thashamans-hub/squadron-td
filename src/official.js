/* ============================================================
   Official map metadata harvested from the sc2arcade.com API.
   Source: https://sc2arcade.com/api/maps/1/251428/details
   These are exact values from the live v13.6 map listing.
   ============================================================ */

export const MAP_META={
  id:194397, regionId:1, bnetId:251428, type:'arcade_map',
  name:'Squadron TD',
  description:'Squadron Tower Defense is a 4v4 Tower Defense in which towers you place come alive to defeat waves of enemies. Amass an army while keeping a high gas production in order to out last the enemy players.',
  website:'http://discord.gg/ysQvWrJ',
  maxPlayers:8, maxHumanPlayers:8,
  publishedAt:'2015-02-02T03:20:56.000Z',
  updatedAt:'2026-11-11T03:19:01.000Z',
  version:{major:13,minor:6,archiveFilename:'SquadTD.SC2Map',archiveSize:8249642},
  author:{name:'kelson',profileId:6450405},
  rating:'3.899', reviews:407
};

/* exact attribute options from the map's GameData XML */
export const ATTRIBUTES={
  Race:['Terran','Zerg','Protoss','Random'],
  Cooperative:['True','False'],
  Builders:[
    ['Vote','Builder mode can be selected in game'],
    ['Standard','Classic builder mode'],
    ['Chaos','Each player starts with a random builder which changes each wave'],
    ['Chaos Refined','A single random builder is chosen each wave for all players to use'],
    ['Random Refined','Each player receives an identical random custom builder which rotates every 4 waves'],
    ['Random Draft','Create a Custom Builder from random options.'],
    ['Hostile Draft','Teams eliminate enemy options then make a Custom Builder from surviving options.'],
    ['Full Draft','Each team takes a turn banning up to 4 units per tier, then make a Custom Builder with the surviving towers.'],
    ['Classic','Classic builder mode (no vote, no custom, no mutators)'],
    ['Classic Refined','Classic mode with random builder for all players']
  ],
  Waves:[
    ['Vote','Game mode can be selected in game'],
    ['1x','Classical game mode'],
    ['3x','Three Ex mode enabled: bonus minerals with triple the enemies']
  ],
  Flags:[
    ['None','No custom flags'],
    ['Lobby','Lobby enabler'],
    ['MaxEco','Maximum Economy Contest'],
    ['Bosses','Boss Waves Contest']
  ],
  Votes:['--','Select','Dynamic','Draft'],
  Lobby:['Select','Dynamic','Classic','Draft','Full','Arena']
};

/* exact variants listed on the map page */
export const GAME_VARIANTS=[
  {id:'3x-select',name:'3x Select',desc:'4v4 with selected builders and 3x the enemies'},
  {id:'3x-draft',name:'3x Draft',desc:'4v4 with drafted builders and 3x the enemies'},
  {id:'3x-dynamic',name:'3x Dynamic',desc:'4v4 with dynamic builders and 3x enemies'},
  {id:'3x-classic',name:'3x Classic',desc:'4v4 with 3x enemies and no mutators or preserve passive'},
  {id:'1x-lobby',name:'1x Lobby',desc:'4v4 game lobby'},
  {id:'1v1',name:'One on One',desc:'Head to head challenge'},
  {id:'coop',name:'Cooperative',desc:'Defend the waves together'},
  {id:'2v2-coop',name:'2v2 Cooperative',desc:'Defend the waves together'},
  {id:'practice',name:'Practice',desc:'Practice builds and theories (no opposing team)'},
  {id:'maxeco',name:'Max Eco Contest',desc:'Max Economy Contest'},
  {id:'boss',name:'Boss Defense',desc:'Boss Defense Contest Preview'}
];

export const HOW_TO_PLAY={
  basic:[
    'Select a builder and build towers to defeat waves of enemies.',
    'Increase gas production at the war center to send units for income.',
    'Protect the central Security System'
  ],
  win:['Defend Your Security System and Outlast the Enemy Team'],
  advanced:[
    'Maximize your income without leaking enemy units.',
    'Tailor your sends to disrupt enemy towers and force leaks.',
    'Coordinate team sends to destroy the enemy Security System.',
    'Join "Squadron Tower Defense" channel for competitive matches.',
    'Visit www.reddit.com/r/SquadronTowerDefense for the latest builds, patch notes, and community news'
  ]
};

/* verbatim patch notes from the live listing */
export const PATCH_NOTES=[
  {version:'13.2',date:'June 7, 2026',items:[
    '- added Shared Vision mutator','- added Capitalism mutator (thanks Abao)','- terrain rework (thanks Phosphatidylinositol)',
    '- Failsafe Suppression Pulse (Suppression Engine): +50% cast range (2 → 3)','- Plasma Shield (Fenix): +7% damage reduction (75% → 80%)',
    '- Tyrannozor (send): +100% income (15 → 30)','- Hell Raiser: +20% life (840 → 1010)',
    '- Throw Molotov (Colonist) -8% attack speed replaced with -5% damage',
    '- Nyx (Wave 29) keeps Stealth Assault after crossing the red line','- Impatience now activates after 4 minutes outside of lane',
    '- Imperial Energizer (Dominion) -25% size (0.5 → 0.375)','- Flame Trooper is now melee (0.5 range)','- added kill button (!debug only)',
    '- fixed worker cost decreasing when speed upgrades queued between workers','- added ability target priority customization (F5)',
    '- changed creep color to orange'
  ]},
  {version:'13.4',date:'August 5, 2026',items:[
    '- Outcast (Ghost) +13% hp (1145 => 1293)','- Imperial Recharge -33% max stacks (3 => 2)','- Wave 28 (Preserver) +20% damage (167 => 200)',
    '- Elusive Shadow (Phantasm) +35% duration (1 => 1.35s)','- Undying Will (Skeletor) -50% energy cost (20 => 10)',
    '- Gravlance (Automaton) -5% cost (480 => 455)','- Locust (Beast) +233% timed life (6 => 20s)',
    '- Capitalism +100% send cooldown (1 => 2s)','- added 3x Classic lobby which has no mutators or preserve passive',
    '- slightly increased chance of activating multiple mutators','- player mutator preference is now saved','- added additional planet backgrounds'
  ]},
  {version:'13.6',date:'November 11, 2026',items:[
    '- updated loading screen','- Lifesteal cap +8% (60% => 65%)','- Soul Flash (Runeguard) -12% damage (25 => 22)',
    '- Flame Behemoth (Send) +20% damage per second (150 => 180)',
    '- Shrapnel Shock (Leviathan) applies effect within 1 radius of target','- Energy Shields (Seer Of Darkness) -33% energy cost (3 => 2)',
    '- renamed Aberration Basher to Tastelope','- Throw Molotov (Colonist) +33% AoE (1.5 => 2); prioritizes enemies with least stacks',
    '- Shrapnel Shock (Leviathan) +50% max stacks (6 => 9), -50% effect (10% => 5%)',
    '- Overcharged Armaments (Pride) +50% damage bonus per energy (2% => 3%)',
    '- Absolution (Auror) +50% AS/stack (4 => 8); -66% stacks per kill (3 => 1)',
    '- Primal Host (Beast) range standardized to other Swarm Hosts (6 => 8)',
    '- Composer (Sylphy) -12% attack range (4 => 3.5); attacks now instant','- Aptitude (Sylphy) -66% move speed bonus per stack (15% => 5%)',
    '- Volley Fire (Tier 3) now grants 5% max HP regen/s at max stacks','- Mini Bosses (!mutator) -33% spell immunity cooldown (3s => 2s)',
    '- Ghost tier 3 passive +25% evade chance (20% => 25%)','- Nuclear Annihilation (Pride) -10% damage (500 => 450)',
    '- Blazed (Flame Trooper) -25% duration (4s => 3s)','- Unison (Crescendo) -20% cast range (2.5 => 2)',
    '- Sky Fury (Dominion) -10% cost (280 => 250)','- Fenix (Elemental) +33% energy (60 => 80)','- Fermata (Alto) +25% AoE (4 => 5)',
    '- Solo +5% HP (1985 => 2085)','- Weldtech / Energizer / Soul Of Legends ignore allies in non-coop modes',
    '- Alto no longer loses energy per second; base energy regen set to 0','- Krogoth -17% unit size (0.75 => 0.625) to prevent pathing issues',
    '- clarified Mini Boss spell immunity description with exact numbers','- Matrix Shield (Encrypter) -67% scan interval (0.75 => 0.25s)',
    '- Mini Bosses spell immunity is no longer affected by time scale','- various visual improvements to modern lifebars',
    '- allied send ping now displays the send cost','- Weldtech scan range increased by 2 units',
    '- fixed Aegis and Havoc attacks to prioritize lowest life fraction','- fixed Siege Tank keeping damage buff when switching targets',
    '- fixed splash attacks scaling with armor attribute additively','- fixed Wraith and Mercurial targeting spell immune units',
    '- fixed Matrix Shield (Encrypter) not fully blocking damage'
  ]}
];
