# Build Plan — Team Fortress Classic Tribute

## Source evidence
- `src/` contains official TFC patch snapshots (lanparty 1999 config set + dated 2005-2009 patch folders) and the **official TFC Player's Guide (manual.zip, March 1999)** — real class descriptions, weapons, abilities, and all 5 retail maps.
- Real data used: 9 classes (Scout, Sniper, Soldier, Demoman, Medic, HWGuy, Pyro, Spy, Engineer) with manual-documented speed/armor/weapons/abilities; 5 maps (2fort CTF, canalzone2 territorial, thewell CTF, the rock keycard, hunted assassination); lanparty per-class .cfg roster (12 entries incl. map/mode presets); server.cfg (mp_teamplay 21, timelimit 30, sv_maxspeed 500).
- Half-Life 1.0.0.9 readme confirms the mod's engine context.

## Tribute design
- Single flagship mode: 2fort-style CTF (the manual's recommended first map) — blue vs red bots, first to 3 caps or 5-minute limit
- 2D top-down canvas tribute of the FPS original
- All 9 classes playable with signature mechanics:
  - Scout: fast, shotgun/nailgun/crowbar, caltrop+concussion grenades, flag-status skill
  - Sniper: charge-to-kill rifle, zoom, nailgun/auto rifle
  - Soldier: 4-rocket launcher + reload, nail grenade, hand nades
  - Demoman: grenade/pipebomb launcher (6), remote detonation, MIRV, detpack-style remote play
  - Medic: medikit heals allies / infects enemies, shotgun pair, super nailgun, concussion
  - HWGuy: 300 armor, slow, spin-up assault cannon, MIRV
  - Pyro: flamethrower (ignites), incendiary cannon (wall-penetrating ignition), napalm zones
  - Spy: disguise menu (team/class/both), tranquilizer, knife backstab, hallucination gas
  - Engineer: sentrygun build/upgrade/repair with metal, dispenser, railgun, EMP
- Bots: 2 blue + 4 red with flag-runner/defender roles — verified a full bot game produces captures and a winner
- Flag rules from manual: carrier killed → flag drops, returns after timeout; capture at battlements

## Fidelity choices
- Class stats/abilities from the official manual text; weapons approximated to manual descriptions
- 2fort map simplified to top-down floorplan (two bases, bridge, flag bunkers, capture points)
- No detpack terrain destruction, no rocket/pipbomb jump, no feign death — documented in KNOWN_ISSUES
