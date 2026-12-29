# Snowfield Mercy

![Concept art: In a silent snowfield a hollow antlered deer surrounds a small red soul with rings of white bullets.](docs/concept-art.svg)

Turn-based RPG with bullet-pattern battles in a snowy field. Fight, talk or show mercy.

> Inspired by an older game. It is not affiliated with or endorsed by that game's creators or rights holders.

**Play it:** https://snowfield-mercy.vercel.app


![snowfield-mercy Architecture](docs/architecture.svg)

## Features

- **Snowfield Mercy combat loop** — overworld exploration → enemy intro dialog → turn-based battle → return to field.
- **Bullet-hell dodging** — your soul is confined to a red box at the bottom of the screen while enemy bullet patterns fill the field. Three pattern types: aimed orbs, expanding rings, and a dense three-arm spiral for the boss.
- **ACT** — per-enemy interactions with real effects: morale breaks that reduce enemy attack, kindness that heals you, and the boss's nihilism question that unlocks its spare.
- **ITEM** — Instant Noodles (heal 30), Caution Ribbon (absorbs an entire enemy phase), Snowball.
- **MERCY** — spare enemies outright, but the SNOW STAG only relents after you ask why or weaken it first — a thematic nod to Snowfield Mercy's mercy system.
- **Three enemies** — Nihilist Puff, Snow Fawn, and the SNOW STAG boss, each with its own pattern and acts.

## How to Play / Controls

| Context | Input | Action |
|---|---|---|
| Title | Z / Enter | Start |
| Field | WASD / Arrows | Walk |
| Dialog | Z / Enter | Advance |
| Battle soul | Arrow keys | Move soul in box |
| Battle menu | W / S | Select FIGHT / ACT / ITEM / MERCY |
| Battle confirm | Z / Enter | Confirm / strike |
| Battle cancel | X / Esc | Back out of submenu |
| Game over | R | Retry (progress kept) |

Glowing markers in the field trigger encounters — circles are regular enemies, the diamond is the boss.

## Getting Started / Run

No build step. Serve the `game/` folder:

```bash
cd game && python3 -m http.server 8000
# then visit http://localhost:8000
```

Or open `game/index.html` directly in a modern browser — pure HTML5 canvas and vanilla JavaScript.

## Verification

```bash
node game/tests/smoke.js
```

The smoke test runs 54 checks covering field movement and collision, encounter triggers, every battle menu verb (FIGHT timing, ACT effects, ITEM use, MERCY spare attempts), bullet pattern spawning and soul collision damage, box confinement, kill and spare endings, boss spare gating, the Caution Ribbon phase-block, player death and retry, and a headless auto-battle that plays to resolution.

## Game Content

### Enemies
- **Nihilist Puff** — drifting cloud, aimed orbs; cannot be spared.
- **Snow Fawn** — ring patterns; sparable.
- **SNOW STAG** — boss with three-arm spirals, aimed bursts, and sweep waves; sparable only after the "Ask Why" act or below half health.

### Items
Instant Noodles (+30 HP), Caution Ribbon (blocks one attack phase), Snowball (flavor item).

## Project Structure

```
snowfield-mercy/
├── game/                  # The playable game — open index.html
│   ├── index.html
│   ├── js/
│   │   ├── data.js        # Map, enemies, acts, items
│   │   ├── sim.js         # Field, dialog, battle sim, patterns
│   │   ├── render.js      # Canvas renderer
│   │   └── game.js        # Input shell
│   └── tests/smoke.js     # Node smoke test (54 checks)
├── docs/                  # Build plan, known issues, playtest notes
├── README.md
├── DESCRIPTION.txt
├── TOPICS.txt
├── TITLE.txt
├── LICENSE
└── BUILD_COMMANDS.txt
```

## Roadmap / Known Issues

- No audio — the 81 ogg files are not decoded or shipped.
- No save system, leveling, or NPCs.

## Credits

- Code, art and text in this repository: the project author, with AI assistance.

## License

MIT, see [LICENSE](LICENSE). It covers this project's own code, art and text.
