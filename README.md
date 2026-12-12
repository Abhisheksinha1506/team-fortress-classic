# Team Fortress Classic Tribute

![Concept art: Red and blue squads clash over a stolen blue flag between two fortified bases.](docs/concept-art.svg)

**A Capture-the-Flag class shooter tribute to Team Fortress Classic — Valve's landmark 1999 Half-Life mod.**

This is a playable HTML5/JavaScript tribute that recreates TFC's flagship mode: nine asymmetric classes, team-based combat, and 2fort-style flag stealing — all in a top-down 2D presentation, against AI teammates and enemies.

## Overview

Team Fortress Classic (TFC) was Valve's class-based multiplayer mod for Half-Life, released in 1999. It remains one of the most influential multiplayer shooters ever made — the direct ancestor of Team Fortress 2. The supplied archive contains extracted official TFC patch files from 2005–2009, including the complete **official TFC Player's Guide** (the retail manual), per-class configuration files from a lanparty install, and Half-Life engine files.

This tribute implements the manual's recommended first experience: **2fort, Capture the Flag**. You pick one of the nine classes and battle red-team bots alongside blue teammates. Steal the enemy flag from its bunker, fight through the mid-map, and return it to your capture point. First team to three captures wins.

## Features

All nine classes from the official manual, each with distinct speed, armor, weapons, and signature abilities:

- **Scout** — the fastest class; shotgun, nailgun, crowbar; caltrop and concussion grenades; flag-status skill. Built for flag running.
- **Sniper** — medium speed; nailgun, auto rifle, crowbar, and the charge-to-kill sniper rifle with zoom. Headshots and long aim multiply damage.
- **Soldier** — the all-rounder; twin shotguns, a four-rocket launcher with manual reload, nail grenade, and hand grenades.
- **Demoman** — explosive specialist; grenade/pipebomb launcher with remote detonation, MIRV grenades, and room-clearing explosives.
- **Medic** — fast support; medikit that heals allies and infects enemies, shotguns, super nailgun, concussion grenades.
- **Heavy Weapons Guy** — a walking tank; 300 armor, very slow, spin-up assault cannon and MIRV.
- **Pyro** — fire expert; flamethrower that ignites targets, incendiary cannon whose fire penetrates walls, and napalm zones.
- **Spy** — the infiltrator; disguise as any class on either team, tranquilizer gun, backstabbing knife, hallucination gas.
- **Engineer** — remote defender; builds and upgrades sentryguns with fetched metal, deploys an armor/ammo dispenser, railgun, EMP grenades.

Supporting systems: vision-accurate hitscan and projectile ballistics, splash damage, status effects (burn, slow, blind, confuse, infection, EMP), a flag system with drops and returns, capture points, respawning, and a win condition.

## How to Play / Controls

| Input | Action |
|---|---|
| WASD / Arrows | Move |
| Mouse | Aim |
| Left mouse | Fire weapon |
| Right mouse | Class special (spy disguise, demoman detonate, soldier reload, engineer build/upgrade, scout flag status, sniper zoom) |
| 1–4 / Q / E | Weapon slots / cycle weapons |
| G | Throw grenade (`,` `.` cycle type) |
| X | Spy disguise quick-key |
| B | Engineer dispenser build |

Objective: pick a class, fight alongside blue bots, steal the **red flag** from the red bunker in the bottom-right, and bring it to the **blue capture point** in the bottom-left corridor. First to three captures — or the highest score when the five-minute timer expires — wins.

## Getting Started / Run

No build step. Serve the `game/` folder:

```bash
cd game && python3 -m http.server 8000
# then visit http://localhost:8000
```

Or open `game/index.html` directly in a modern browser — pure HTML5 canvas and vanilla JavaScript, zero dependencies.

## Verification

```bash
node game/tests/smoke.js
```

The smoke test runs 47 checks covering the class roster, every class's signature weapon and ability (sniper charge, spy knife backstab and disguise, medic healing, engineer sentry construction and firing, demoman remote pipebomb detonation, soldier rockets, pyro ignition, HWGuy spin-up cannon, scout speed), flag pickup/drop/capture, respawning, and both win paths. A headless bot-vs-bot simulation confirms full CTF games complete with captures and a winner.

## Game Content

### Classes
Nine classes exactly as documented in the official manual, from the fragile-but-fast Scout to the 300-armor HWGuy.

### Map
A 2fort-inspired layout: two fortified bases at opposite ends, a contested mid-map hall, a water trench, and flag bunkers reached through guarded doors — rendered top-down with capture points in each team's "battlements" corridor.

### Bots
Two blue teammates and four red enemies with distinct roles: flag runners that push for the enemy flag and defenders that hold their own. Bots use class-appropriate weapons, aim with inaccuracy, and contest flags — verified to produce complete games.

## Project Structure

```
team-fortress-classic/
├── game/                  # The playable game — open index.html
│   ├── index.html
│   ├── js/
│   │   ├── data.js        # Map, 9 classes, weapons, grenades
│   │   ├── sim.js         # Simulation: combat, AI, flags, scoring
│   │   ├── render.js      # Canvas renderer + HUD
│   │   └── game.js        # Input shell
│   └── tests/smoke.js     # Node smoke test (47 checks)
├── wiki/                  # Wiki: source archive, classes, maps
├── docs/                  # Build plan, known issues, playtest notes
├── README.md
├── DESCRIPTION.txt
├── TOPICS.txt
├── TITLE.txt
├── LICENSE
└── BUILD_COMMANDS.txt
```

## Roadmap / Known Issues

- Original is a first-person Half-Life mod; this tribute is top-down 2D.
- Only 2fort CTF is implemented — canalzone2, thewell, the rock, and hunted modes are not.
- Detpack terrain destruction, rocket jump, pipebomb jump, and spy feign-death are omitted.
- No audio or class voice barks; bots use simplified AI.

## Background

Team Fortress Classic was created by Valve (Robin Walker, Ian Luck, David Kirsch) and released in 1999 as a free Half-Life mod. It drew on the 1996 original Team Fortress and introduced the class-based asymmetric multiplayer formula that defined the genre — and directly evolved into Team Fortress 2 in 2007. The supplied archive preserves official patch snapshots and the retail manual.

## Credits

- Tribute build: game-factory pipeline
- Source material: official TFC patch files and Player's Guide from the supplied archive
- All tribute code, map, and presentation are original work.

## Disclaimer

This is an unofficial fan tribute for educational and preservation purposes. Team Fortress Classic, Half-Life, and Valve are trademarks of Valve Corporation. No affiliation with or endorsement by Valve is implied. No original game assets are included — all code and visuals are original.

## License

MIT — see [LICENSE](LICENSE). The tribute code is released under MIT; underlying IP remains with its respective owners.
