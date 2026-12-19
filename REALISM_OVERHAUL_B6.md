# DEAD ZONE — REALISM OVERHAUL B6

Central development roadmap for DEAD ZONE's move toward a polished, realistic modern
military FPS, while staying playable on an iPhone 12 mini.

Written 2026-12-19. Engine: Three.js, single-file client (`0-index.html`) plus a Node
WebSocket server (`server.js`). No rebuild. Every phase ships incrementally to `main`,
which deploys to Render.

---

## 0. HARD TRUTHS (read this before planning anything)

These constrain every phase below. Ignoring them is how the roadmap turns into fiction.

1. **Model quality is the ceiling, not the code.** Detail in buildings, weapons, zombies
   and vehicles comes from geometry and textures. That means sourcing or authoring assets
   (glTF/GLB plus PBR texture sets), not editing JavaScript. Lighting, materials, fog,
   particles, colour grading, layout and effects are ours to change in code. Polygons are not.
2. **Mobile budget is the wall.** The iPhone 12 mini is the test device. Measured on HIGH:
   52-60 fps with 98-232 draw calls. On ULTRA it collapses to 15-20 fps with 300-700 ms
   frame spikes. Steady-state HIGH is the target; ULTRA is a showcase preset.
3. **"AAA" is a direction, not a claim.** Match the mood, lighting and surface response of
   the reference images at 60 fps. Do not chase per-pixel ray tracing, contact-hardened
   dynamic shadows, or film-depth-of-field on this hardware.
4. **Nothing counts until it runs on the phone.** Syntax checks and desktop runs are
   necessary, never sufficient. A phase is complete only after a device session with
   recorded FPS, frame time, draw calls, triangles and memory.

---

## 1. CURRENT BASELINE (measured, not estimated)

| Metric | Value | Source |
|---|---|---|
| Preset under test | HIGH | device session |
| Steady-state FPS | 52-60 | device overlay |
| Frame time | 16.6 ms | device overlay |
| worst10s | 34-43 ms | device overlay |
| Spike range (steady) | 13-33 ms | device overlay |
| Draw calls | 98-232 | device overlay |
| Triangles | up to 282k on transition frames | device overlay |
| ULTRA | 15-20 fps, 300-700 ms spikes | device overlay |
| Resume-from-background (pre-fix) | 15 fps, 65.8 ms frame, 587 ms worst10s | device overlay |
| Audio | every `/au/*.mp3` returned 500 | live site probe |

Known defects at baseline:

- `/au/*.mp3` 500s: repo has no `au/` folder and no `au.zip`; audio lives in repo root.
  Server threw 500 instead of 404 on the missing path. **Fixed in `server.js`** (root
  fallback + ENOENT to 404). Verified live, returns 200 with bytes.
- Resume-from-background produced one enormous catch-up frame. **Fixed** (`rsg1` guard:
  clock drained on hide and pagehide, `dt` clamped, first frame back is a no-op).
- End-card rebuilt up to 4 character models per match without freeing them; three side
  renderers were never disposed. **Fixed** (`gdis1`, 13 sites, deferred disposal queue).
- 8 console errors on map load, all caught by the game's own try/catch, one a
  `ReferenceError` on `MODE` inside `buildmap` (temporal dead zone). **In progress.**
- Tutorial auto-advances without input (observed 2/7 to 6/7 hands-off). Open.
- Repo `index.html` is a 586-byte plain-text accessibility dump, not the game. Delete it.

Passes already landed in `0-index.html`, each tagged for grep-and-revert:

| Tag | Effect | Kill switch |
|---|---|---|
| `GOLDEN HOUR` | warm low sun, gold horizon fog, warm exposure blend | `?gh=0`, checkbox |
| `gdis1` | renderer/geometry/material disposal | none needed (no-op when idle) |
| `rsg1` | resume catch-up guard | none needed |
| `wet1` | asphalt/puddle warm tint + roughness drop on golden hour | `?gh=0` |
| `night1` | faint cool lift on zombie materials for night readability | `?night1=0`, `?night1v=0..1` |
| `map1` | map-load error fixes (in progress) | revert tag block |

---

## 2. DEVELOPMENT PRIORITIES

Order is deliberate. A beautiful sunset over a game that stutters is still a stuttering game.

1. Stability: crashes, white screens, resume, memory growth, preset switching.
2. Ground and materials: cheapest visible realism per millisecond.
3. Lighting and atmosphere: second cheapest, biggest mood payoff.
4. Environmental detail and props: geometry, needs LOD discipline.
5. Zombie and weapon realism: gated on asset sourcing.
6. HUD and polish.
7. Performance pass and device certification.

---

## 3. PHASE PLAN

### B6.1 — DEAD STREET environment prototype

Goal: one map that reads as a real place, used as the visual benchmark for every later phase.

- Sidewalk/curb elevations, drains, road markings, cracked asphalt decals, rubble scatter.
- Layered grime on vertical surfaces: rust streaks, chipped paint, water staining.
- Interior pass: rooms with believable furniture density, doorways that read with light.
- Environmental storytelling: abandoned positions, sandbags, burnt-out vehicle placement.
- Kill switch: new detail is parented to `b61` groups, `?b61=0` skips construction.

Acceptance: HIGH preset holds 55+ fps, draw calls stay under 260, visible difference
against the current DEAD STREET frame in a side-by-side.

### B6.2 — Weapon and first-person realism

- Material work first: worn metal, polymer, brass glint on casings, glove fabric response.
- Recoil and sway character per weapon (already separate stats; make them *feel* apart).
- Muzzle flash and shell ejection timing polish, impact decals per material class.
- Hand/arm model upgrade requires a sourced asset; without one, improve what exists:
  positioning, FOV feel, idle breathing, sprint transition timing.

Acceptance: first-person pass in LOW/MEDIUM/HIGH/ULTRA with no shader-compile stutter on
weapon swap.

### B6.3 — Zombie character realism

- Asset-gated for models, faces and skin. In code meanwhile: hit reaction timing, flinch
  direction, death variety, gait variation, attack windup telegraphs.
- Blood and damage decals, bruising via vertex tint where the material allows.
- Keep `night1` readability; verify zombies still read against dark ground after any
  material change.

### B6.4 — Ground, vehicles and environmental props

- Vehicle variants: intact, stripped, burnt, on-blocks. Damaged bodywork via normal maps.
- Glass: cracks, dirty panes, broken shards, cheap screen-space fake reflection.
- Props: signage, barriers, hydrants, containers, water towers, vegetation clusters.
- LOD tiers per prop class, with a hard tri budget per instance.

### B6.5 — Lighting, atmosphere and reflections

- Contact-shadow approximation via ambient occlusion baked into ground textures.
- Light shaft / god-ray cards near windows and doorways.
- Improved fire and smoke: fewer, longer-lived sprites, additive layering.
- Colour grading per time of day; unify with `GOLD1` so the golden-hour switch owns all of it.
- Wet reflections stay env-based. Real planar mirror reflections are out of budget on this device.

### B6.6 — HUD and final visual consistency

- Spacing and icon weight audit at iPhone 12 mini resolution.
- Safe-area verification in landscape and portrait.
- Customizable layout preserved; nothing hidden by default that a player needs.
- Consistent typography across menus, HUD and post-match screens.

### B6.7 — Performance optimization and device certification

- Preset matrix run: LOW / MEDIUM / HIGH / ULTRA, every map, every mode.
- 20-minute session per preset with memory sampling; no upward creep across rematches.
- Shader pre-warm on load to kill first-encounter compile spikes.
- Temperature and battery note per preset.
- Document the shipping recommendation (currently HIGH).

---

## 4. TECHNICAL NOTES

- **Single file.** All client work lands in `0-index.html`. Tag every block with a unique
  comment (`/*b61*/`) so `grep -n b61 0-index.html` gives a mechanical revert list.
- **Never break the five landed passes.** After each edit, confirm marker counts:
  `GOLDEN HOUR` 3, `gdis1` 13, `rsg1` 1, `wet1` 7, `night1` present.
- **Disposal discipline.** Anything constructed per map or per match goes through the
  existing `dzDrop` path so geometries, materials and textures are released.
- **No new per-enemy lights.** Material-level tint only. One light per enemy kills the frame.
- **Preset awareness.** Every visual feature reads the preset table (`Q` / `applyQ`) and
  degrades on LOW instead of being forced on.
- **Shader compile cost.** New materials mean new programs. Introduce them behind a pre-warm
  pass rather than at first sight of an object mid-firefight.
- **Server.** `server.js` serves static files and relays multiplayer. It must not be part of
  visual work. It already carries the audio fallback fix (`au1`).

---

## 5. PERFORMANCE REQUIREMENTS

| Preset | Target FPS | Ceiling draw calls | Notes |
|---|---|---|---|
| LOW | 55+ | 120 | no new detail passes, no night lift above 0.16 |
| MEDIUM | 55+ | 180 | core detail on, effects trimmed |
| HIGH | 55+ | 260 | shipping target, wet + night at 0.30 |
| ULTRA | 40+ | 380 | showcase only, expect thermal throttling |

Hard rules: no frame over 100 ms in steady play; no upward memory trend across five
rematches; no freeze longer than 500 ms on a preset switch.

---

## 6. TESTING PROCEDURE (per phase)

Before:
1. Screenshot the current state of the affected map/mode at a fixed position and time of day.
2. Record FPS, frame time, worst10s, draw calls, triangles.

During:
3. Syntax check every script block (module blocks via `node --input-type=module`).
4. Confirm no duplicate identifiers and no new console errors on load.
5. Load each affected map and mode once.

After:
6. Device session on the iPhone 12 mini, same preset, same position, same time of day.
7. Side-by-side against the before screenshot and the reference target image.
8. Record the same metrics. Any regression in FPS or draw calls blocks the phase.
9. 20-minute session for stability phases and any phase touching materials or lights.

Rules: fake-renderer or desktop-only results are never proof of device performance. No phase
is marked complete without a device screenshot and a metric row.

---

## 7. PROGRESS TRACKING

Status keys: planned / in progress / code complete / device verified.

| Phase | Status | Notes |
|---|---|---|
| B6.0 stability prereqs (audio, resume, disposal, map errors) | in progress | audio fixed and live, resume fixed, disposal in, map errors under repair |
| B6.1 DEAD STREET prototype | planned | benchmark map |
| B6.2 weapon and FP realism | planned | material work first, models asset-gated |
| B6.3 zombie realism | planned | hit reactions in code now, models asset-gated |
| B6.4 ground, vehicles, props | planned | LOD tiers required |
| B6.5 lighting, atmosphere, reflections | code complete (partial) | golden hour + wet roads shipped; god rays, fire, grading remain |
| B6.6 HUD and consistency | planned | |
| B6.7 performance and device certification | planned | final gate |

---

## 8. ROLLBACK

- Every pass is a tagged comment block. Reverting means deleting that block, nothing else.
- Keep the pre-pass file: `0-index.before-golden.html` is the untouched original.
- Version every deployment in the commit message with the pass name and date.
- If a pass causes a device regression, revert the block, redeploy, and record the failure
  here so the phase is not retried blind.
