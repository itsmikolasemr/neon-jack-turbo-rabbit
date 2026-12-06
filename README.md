# Neon Jack: Turbo Rabbit

A modern, high-energy 2D run-and-gun action platformer built as a mobile-first **iOS Progressive Web App (PWA)**, inspired by the 1994 classic *Jazz Jackrabbit*.

## Play in Browser / iPhone (PWA)

- **Live Play (GitHub Pages):** `https://itsmikolasemr.github.io/neon-jack-turbo-rabbit/`
- **Install on iPhone:** Open the live URL in **Safari**, tap **Share → Add to Home Screen**, then launch **Neon Jack** in fullscreen landscape mode.

## Phase 1 Features

- **High-Speed Momentum & Slope Physics:** Fast acceleration/skidding, smooth 45° and 26.5° slopes, coyote time, jump buffering, drop-through wooden bridges (`Down + Jump`), vertical/diagonal springs, and speed boost pads.
- **Dynamic Look-Ahead Camera:** Velocity-driven forward lead with crouch look-down peek and impact screen shake.
- **4 Weapons:**
  1. **Plasma Blaster** — unlimited fast cyan plasma bolts.
  2. **Hyper Bouncer** — lime plasma orbs that ricochet off walls, ceilings, floors, and slopes.
  3. **Plasma Toaster** — short-range piercing flame wave.
  4. **RF Twin Missiles** — dual spreading rockets with splash explosions.
- **Pickups & Power-ups:** Carrots (+1 HP), Golden Carrots (Full HP), Gems/Coins, Ammo Crates, 2-hit Energy Shield, and the flying **Blue Bird** companion.
- **World 1 – Act 1: Crystal Jungle:** Complete start-to-finish stage with split high/low routes, Grunt/Jetpack/Turret robotic turtles, checkpoints, and a spinning Goal Sign with Rank (`S`/`A`/`B`/`C`) tally.
- **Procedural HD Canvas & Web Audio Synth:** 3-layer parallax backdrop, additive bloom lighting, zero external asset dependencies, procedural arcade SFX, and a 138 BPM chiptune-synth soundtrack.

## Controls

| Action | iOS Touch | Keyboard |
| --- | --- | --- |
| Move Left / Right | Left Thumbpad | `A` / `D` or `←` / `→` |
| Aim Up / Crouch | Thumbpad Up / Down | `W` / `S` or `↑` / `↓` |
| Jump | `JUMP` button | `Space` / `Z` / `K` |
| Fire (Hold for Autofire) | `FIRE` button | `X` / `J` / `Shift` |
| Switch Weapon | `WPN` button / HUD pill | `Q` / `E` / `1`–`4` |
| Pause | Top-right `II` button | `P` / `Esc` |

## Local Development

```bash
npm install
npm run dev
```
