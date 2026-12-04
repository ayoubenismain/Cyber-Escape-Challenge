# Asset inventory and licences

## Shipped assets (all original or open-licensed)

| Asset | Source | Licence |
|---|---|---|
| All 3D models: doors, chains, padlocks, furniture, CRT, tower, keyboard, busts, statue, armillary, globe, telescope, props | Procedural Three.js geometry written for this project (`src/objects/*`) | Project's own |
| All textures: plaster, stone, wood, paper, iron, bronze, marble, plastic, carpet, paintings, dust, light shafts | Generated at runtime on canvas (`src/assets/textures.js`) | Project's own |
| Paper backgrounds for documents, OS wallpaper and icons, cursor | Generated (canvas, CSS, inline SVG) for this project | Project's own |
| UI icons (hourglass, gear, lock…) | Inline SVG drawn for this project (`src/ui/dom.js`, `src/computer/icons.js`) | Project's own |
| All sounds: footsteps, creaks, chains, paper, drawer, boot chime, keys, hum, ambience | Synthesised with Web Audio at runtime (`src/audio/AudioManager.js`) | Project's own |
| Fonts: Cormorant Garamond, Spectral, Special Elite, Caveat, VT323 | `@fontsource/*` npm packages, bundled locally (no CDN) | SIL Open Font License 1.1 |
| three.js | npm | MIT |

"Horizon XP" is a fictional, original OS look inspired by mid-2000s desktops. No Microsoft assets, logos or wallpapers are used.

## Reference images (not shipped as content)

`public/assets/images/*` are the art-direction references supplied by the team. They are not used as textures or backgrounds.
Because they live in `public/`, they are currently copied into `dist/` (about 5 MB). Move them to `docs/references/` before release.

## Missing or temporary assets (next phase)

- **Recorded audio.** Everything is synthesised. Real foley (door creak, chains, CRT whine, HDD) and the Mnémo narration voice should be recorded and wired in with `registerSample`.
- **Hero GLB models.** Consider proper models for the bust, the statue and the double door if procedural detail is judged insufficient.
- **Baked lighting and lightmaps.** These would replace runtime shadows and let the low preset look closer to the high one.
- **Rooms II (2027–2045) and III (2046).** Only their vestibules and plaques exist; the doors stay locked behind placeholder challenges.
- **Final puzzle content.** Documents, websites, files and codes are all marked as placeholders.
