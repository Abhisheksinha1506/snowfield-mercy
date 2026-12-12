// 81 ogg battle sounds (snd_enterBattle, snd_hitPerfect, snd_wrenFly,
// snd_, snd_sans, snd_laz, snd_victoryDumb), menu_0 + chapter1_0 textures.
const UNP_DATA = (() => {
  const TILE = 24;
  // Chapter-1-style overworld: snowy field -> forest path -> boss clearing.
  // # tree/wall, . snow, , path, D deer-nest decor, E encounter trigger, B boss arena, ~ water/ice hazard
  const MAP = [
    '########################',
    '#,,,,,,,,,,,,,,,,,,,,,,#',
    '#,,,,,,,,,,,,,,,,,,,,,,#',
    '#,,,##,,,,#,,,,#,,,,#,,#',
    '#,,,,,,,,,,,,,,,,,,,,,,#',
    '#,,,,,,,,,E,,,,,,,,,,,,#',
    '#,,,,,,,,,,,,,,,,,,,,,,#',
    '#,,#,,,,#,,,,#,,,,#,,,,#',
    '#,,,,,,,,,,,,,,,,,,,,#,#',
    '#,,,,,,,,,,,,,,,E,,,,,,#',
    '#,,,,,,,,,,,,,,,,,,,,,,#',
    '#,,,,,,,,,,,,,,,,,,,,,,#',
    '#,,,#,,,,#,,,,#,,,,#,,,#',
    '#,,,,,,,,,,,,,,,,,,,,,,#',
    '#,,,,,,,E,,,,,,,,,,,,,,#',
    '#,,,,,,,,,,,,,,,,,,E,,,#',
    '#,#,,,,#,,,,#,,,,#,,,,,#',
    '#,,~~~~~,,,,,,,,,,,,,#,#',
    '#,,~~~~~,,,,,,........,#',
    '#,,~~~~~,,,,,,,.B...B.,#',
    '#,,,,#,,,,#,,,,.......,#',
    '#,,,,,,,,,,,,,........,#',
    '#,,,,,,,,,,,,,,,,,,,,,,#',
    '########################',
  ];

  const ENEMIES = {
    puff: {
      name: 'Nihilist Puff', hp: 46, atk: 4,
      pattern: 'orb', color: '#cfe8ff',
      acts: [
        { id: 'check', name: 'Check', desc: 'A nihilist cloud. It believes in nothing — not even itself.', effect: 'defDown' },
        { id: 'murmur', name: 'Murmur', desc: 'You whisper that the void is cold. It shivers.', effect: 'atkDown' },
      ],
      spareOk: false, intro: 'A Nihilist Puff drifts down from the gray sky.\n"nothing matters," it hums.',
    },
    frosty: {
      name: 'Snow Fawn', hp: 72, atk: 6,
      pattern: 'ring', color: '#a8e0ff',
      acts: [
        { id: 'check', name: 'Check', desc: 'A young snow fawn, antlers wrapped in static.', effect: 'defDown' },
        { id: 'antler', name: 'Polish Antlers', desc: 'You brush snow from its antlers. It glows faintly.', effect: 'heal' },
      ],
      spareOk: true, intro: 'A Snow Fawn blocks the path, antlers crackling.\nIt does not run. It has seen the end already.',
    },
    boss: {
      name: 'SNOW STAG', hp: 160, atk: 8,
      pattern: 'deer', color: '#ffd76a', boss: true,
      acts: [
        { id: 'check', name: 'Check', desc: 'THE SNOW STAG. The nihilism given form. It has already won.', effect: 'defDown' },
        { id: 'feed', name: 'Offer Snow', desc: 'You pack a snowball and offer it. The deer accepts.', effect: 'heal' },
        { id: 'question', name: 'Ask Why', desc: '"Why are you here?" The deer is quiet for a long time.', effect: 'spareHint' },
      ],
      spareOk: true, intro: 'The SNOW STAG stands at the end of the field.\nBehind it: nothing. Ahead of it: you.\nIts antlers hum a frequency that hurts to hear.',
    },
  };
  const ENCOUNTERS = { E: ['puff', 'frosty'], B: ['boss'] };

  const ITEMS = {
    pie:   { name: 'Instant Noodles', heal: 30, desc: 'Restores 30 HP. Tastes like void.' },
    ribbon:{ name: 'Caution Ribbon', heal: 0, desc: 'Blocks one bullet pattern. (1 use)' },
    snowball:{ name: 'Snowball', desc: 'A perfect snowball. Throw it? (ACT only)' },
  };

  const PLAYER = { hp: 92, hpMax: 92, x: 3 * TILE + 12, y: 2 * TILE + 12 };
  const SOUL = { box: 170, speed: 190, r: 5 };

  return { TILE, MAP, ENEMIES, ENCOUNTERS, ITEMS, PLAYER, SOUL };
})();
if (typeof window !== 'undefined') window.UNP_DATA = UNP_DATA;
if (typeof module !== 'undefined') module.exports = UNP_DATA;
