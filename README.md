# OVERDRIVE: Crash Test Run

Skunkworks game 2 for RF: a side-scrolling arcade driving game for **Reliance Foundry**, in the style of
early-90s arcade cabinets. Jump the bollards, shoot down the Dreadlight Syndicate, and learn the difference
between decorative, non-rated and crash-rated bollards the hard way.

Everything (pixel art, parallax scenery, bitmap font, FM-synth soundtrack and sound effects) is generated in code.
There are no dependencies and no build step.

## Run it

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

Any static file server works. It's best on a PC with sound on. Gamepads are supported.

## Controls

| Action | Keyboard | Gamepad |
|---|---|---|
| Gas / brake | Right / Left (or D / A) | D-pad, stick, RT / LT |
| Jump (moto: jump again in the air to double jump) | Space, Up or W | A |
| Boost: **nitro** on the ground, **launch** in the air | X or K | B / RB |
| Fire roof cannon (up-forward + straight ahead) | Z or J | X / Y / LB |
| Start | Enter | Start |
| Insert coin | C | Select |
| Pause | P or Esc | |
| Mute / CRT filter / Fullscreen | M / V / F | |

### Phones and tablets

Touch-first devices get on-screen controls automatically: BRAKE and FIRE under the left thumb, JUMP and BOOST under
the right. Gas is automatic. Landscape gives the biggest picture; portrait puts the controls below it. Swipe to browse
the menu pages. All of it lives in `src/ui/touch.js`, which desktops never load.

There are deliberately no Shift bindings, because tapping Shift on Windows triggers Sticky Keys.

## How it plays

- A short, skippable **HOW TO DRIVE** demo runs before a new game and in attract mode. A self-driving car shows each control, and the key caps light up as it presses them. Press Enter to skip.

- **Speed is everything.** The speedometer has a **jump line**. Above it, a jump clears a bollard. Below it, you only hop and clip the top.
- **Stored boosts:**
  - On the ground, a boost is a nitro burst up to jump speed.
  - In the air, it's a **launch** that clears double and triple rows.
- **Bollards:**
  - **Decorative** smashes apart (small hit).
  - **Non-rated steel** bends over (medium hit, big slowdown).
  - **Crash-rated K4 / K8 / K12** stops you dead (heavy hit). A Reliance recovery crane then lifts you past the whole row. Land on top of them instead and you can ride along a row without damage.
  - **Retractables** rise and fall.
- **Clean jumps** build a chain multiplier. Clearing a double or triple row in one jump pays a bonus.
- **Dreadlight Syndicate:**
  - **Hornet** helicopters drop bombs.
  - **Mule** helicopters drop bollards into your path. Their landing spots are marked in red.
  - **Raider** buggies ram you from behind. They can't jump, so lead them into crash-rated bollards.
- **Five zones**, each with checkpoints A to E:
  1. Sunset Suburbs
  2. Downtown Neon
  3. Harbour Docks
  4. Airport Perimeter
  5. Syndicate HQ (in a storm)
- **Bosses:**
  - **SKYHOOK:** a gunship that you shoot down.
  - **JUGGERNAUT:** a ram truck that can't jump, so you lure it into crash-rated bollards.
  - **THE RIPPER:** an excavator. Shoot its bucket and jump what it throws.
  - Zones 4 and 5 bring them back in combination.
- **Bonus stage: Crash Test Range.**
  - Lock the power and angle, then launch off the test ramp and bounce for distance.
  - Decorative bollards and test rigs bounce you on. Drones kick you higher. Crash-rated bollards stop you instantly.
  - Distance earns boosts for the next zone.
- After zone 5 the game loops to a harder lap 2.

## Vehicles

| Vehicle | Character |
|---|---|
| **Hatch** | Balanced all-rounder |
| **Ridgeback 4x4** | Slow and tough. Plows through non-rated steel and shrugs off potholes. |
| **Vermilion GT** | Very fast with low armor. Lands hard. |
| **Mustard Moto** | Fragile. Double jump and flips for bonus points. |

## Tech notes

- **Code:** vanilla ES modules.
- **Rendering:** 400x225 internal canvas (16:9, early-90s arcade scale), fixed 60 Hz simulation, presented through a WebGL CRT shader. Toggle the shader with V.
- **Sprites:** drawn with shapes on tiny canvases, then snapped to hard pixels with a dark outline (`src/gfx/art.js`). Skies use ordered dithering.
- **Audio:** Web Audio subtractive and 2-operator FM synth (brass, slap bass, bells, e-piano), drum machine and lookahead sequencer. Nine original songs live in `src/audio/songs.js`.
- **Layout:**
  - `src/game/`: simulation (`game.js`), course generator (`level.js`), enemies, bosses, bonus stage, renderer.
  - `src/ui/`: HUD and menu screens.

### Dev / test URL flags

| Flag | Effect |
|---|---|
| `?skip` | Skip the power-on and boot screens |
| `?play` | Start immediately |
| `?zone=N` | Start in zone N (1-5) |
| `?vehicle=N` | Pick a vehicle (0-3) and skip the select screen |
| `?range` | Jump straight to the bonus stage |
| `?autopilot` | Let the demo AI drive |
| `?notut` | Skip the How-to-Drive demo |
| `?touch` | Force the touch controls on (`?touch=0` forces them off) |
| `?turbo` | Catch-up stepping for slow headless browsers |

`window.OD` exposes `state`, `game`, `range`, `tutorial` and `toBoss()` for debugging.

## Branding

The official Reliance Foundry logo and icon live in `assets/brand/`, copied from the brand master files.
Per the brand guide, they are only ever scaled uniformly: never recoloured, stretched, rotated or redrawn.
Game colours use the brand palette: Cast Iron, Vermilion (crash-rated bollards), Mustard and Electric Blue.
