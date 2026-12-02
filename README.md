# G0046: Moon Walker

A zero-asset 2D HTML5 Canvas low-gravity lunar platformer. Guide your astronaut across floating regolith ledges, master high-arc lunar bounds and mid-air momentum drift, collect glowing lunar crystals, dodge orbital patrol drones, and reach the extraction beacon across two progressive sectors.

## Features

- **Low-Gravity Lunar Physics:** Frame-rate-independent `requestAnimationFrame` simulation with reduced gravity (`380 px/s²`), high-arc jumps, variable jump height on early release, and reduced air drag for authentic lunar drift.
- **2 Progressive Sectors:**
  - **Level 1 — Lunar Training:** Safe, forgiving ledges designed to teach jump arcs, hang-time, and air control.
  - **Level 2 — Orbit Gauntlet:** Narrower platforms, wider gaps, and 3 moving patrol hazards (`x` and `y` axes).
- **Collectible Lunar Crystals & Live HUD:** Gather glowing crystals (`+100` points each) while tracking your current sector, score, and `MM:SS.d` mission timer in the top HUD.
- **Visual Effects:** Procedural twinkling parallax starfield, distant Earth backdrop, pulsing extraction beacon, jump thruster puffs, landing dust clouds, and crystal sparkle bursts.
- **Web Audio Synthesis:** Zero-asset retro space sound effects synthesized on the fly via the Web Audio API (jump sweep, soft landing thud, crystal chime, level-clear arpeggio, and game-over buzz).

## Controls

| Key | Action |
| --- | --- |
| `A` / `D` or `←` / `→` | Move left / right |
| `Space` / `W` / `↑` | Lunar jump (tap for short hop, hold for full arc) |
| `R` | Restart mission from Level 1 |
| `Enter` / `Space` | Launch, continue, or retry on overlay screens |

## Project Structure

- `index.html` — Semantic page structure, HUD bar, `800x540` `<canvas>`, and modal overlay container.
- `styles.css` — Deep-space viewport styling, state-themed overlays, and HUD layout.
- `script.js` — Game loop, lunar physics, AABB collision resolution, level loader, `MovingBlocker` entities, particle system, canvas renderer, and Web Audio synthesizer.

## How to Run Locally

No build step or dependencies are required:

1. **Direct Open:** Double-click `index.html` (or open it in any modern browser).
2. **VS Code Live Server:** Right-click `index.html` and select **Open with Live Server**.
3. **Local Python Server:**
   ```bash
   python3 -m http.server 8000
   ```
   Then visit `http://localhost:8000` in your browser.
