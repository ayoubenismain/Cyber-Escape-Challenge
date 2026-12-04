# Cyber Escape Challenge — Le Musée des Souvenirs du Futur

AMAN Technologies challenge, Nuit de l'Info 2026. An immersive first-person 3D escape room
(Vite + vanilla Three.js), built to plug into the museum app (Linkwalk fork).

> **Current phase: UI/UX and interaction foundation.** All puzzles, passwords and codes are
> **placeholders**. The real cybersecurity challenges come in the next phase, in
> `src/challenges/definitions.js` and `src/data/*`.

```bash
npm install
npm run dev      # http://localhost:5173  (add ?debug to show the FPS/draw-call panel and the event log)
npm run build    # dist/  (base: './', so it can be served from any sub-path)
```

## Experience flow

1. **Menu (scene 01)**: a far camera in the vaulted hall, with a closed double door under the hourglass emblem.
   The buttons are Commencer, Continuer (shown only when a save exists), Paramètres, and Mode 2D accessible.
2. **Cinematic**: the UI fades out, the camera dollies in, the door creaks open, and the camera passes into the central room.
   With *Reduced motion* on, this is a fade instead.
3. **Central room (scene 02)**: three doors, driven by `src/data/doors.js`.
   The left and right doors are chained and padlocked; the centre door is open, with warm light behind it.
4. **Room I, 2006 (scene 03)**: a beige CRT, tower, keyboard and mouse on a rustic table.
   You can also search papers, a filing cabinet, a corkboard, a calendar, a trash bin and a bookshelf.
5. **Computer mode**:
   - Power the tower on (`E`), then use the monitor. The camera glides to the glass and the HTML OS "Horizon XP" is projected onto the CRT.
   - The boot can be skipped, or made instant in Settings.
   - Apps: Explorer, Notepad, Browser, a View-source window, Command prompt and Image viewer.
   - The browser has a right-click menu (*Afficher le code source* / Ctrl+U, *Inspecter l'élément* / F12), plus *Affichage › Source* and *Outils › Outils de développement* in the menu bar for touch screens. Everything stays inside the virtual browser; the real DevTools are never needed.
6. **Room 01 challenge, "Behind the visible web"** (`src/challenges/Room2006Mission.js`):
   1. Read the archivist's note pinned to the wall.
   2. Log in (`archiviste` / `memoire06`, from the sticky note on the monitor) and open *Mes documents › Archives › rapport_archiviste.txt*.
   3. Visit `http://www.musee-memoire.fr/archives.html`. The *Mars 2006* entry looks partly restored.
   4. View the source or inspect the element. The flag `MNEMO{behind_the_visible_web}` is in an HTML comment. It is never rendered and never highlighted.
   5. Leave the computer and enter the flag on the wall-mounted **restoration terminal**. A wrong code gives *Code incorrect*; a correct one gives *Code accepté — Casier déverrouillé*.
   6. Open the security locker (`E`) and pick up the **Room II key** (inventory, persisted, collected once).
   7. Back in the Hall du Temps, the left door shows *Cette porte nécessite une clé* without the key and *Déverrouiller la porte* with it. The key turns in the padlock, the chains fall and the door opens. Walk in yourself.
   - Mnémo hints only appear on request: the HUD pause menu, the journal or the 2D header.
   - Every step is saved in `GameState.mission['room-2006']` (save v4, migrated from v3), so reloading at any stage restores the terminal, locker, key and door.

Controls:
- Movement: WASD / ZQSD. Physical key codes are used, so AZERTY works automatically.
- Mouse to look, `E` to interact, `Shift` to sprint, `F` for the flashlight, `Esc` to pause or go back.
- Touch: a joystick on the left, drag on the right to look, tap an object or the *Use* button to interact.

## Architecture

```
src/
  main.js                  mountCyberEscape(container, { adapter, config }) → { game, destroy }
  core/        Game.js (modes: loading/menu/cinematic/explore/inspect/computer/paused/2d), EventBus, Tween, storage
  state/       Settings (persisted prefs), GameState (versioned save v4: doors, clues, challenges, computer, player, inventory, mission)
  i18n/        t()/tr(); UI strings in strings.js (FR/EN); content strings live next to the data
  assets/      procedural textures (canvas fBm → color/normal/roughness), shared materials
  world/       World (rooms, lights, visibility culling), Architecture, StaticBuilder (merges static geometry per material),
               Collision (XZ circle vs AABB), DoorController (data-driven doors, chains, unlock animation)
  objects/     Door, ChainLock, Furniture, Art, Decor, Props, Computer, MissionProps (wall note, terminal, locker, key)
  interactions/InteractionManager (centre ray / tap pick, wall occlusion, trigger-by-id shared with 2D mode)
  controls/    Input (KeyboardEvent.code), FirstPersonController
  ui/          HUD, Menus (loading, main, pause, settings, completion), Inspector (paper docs, items, journal), TouchControls, Mode2D,
               RestorationTerminal (code-entry panel)
  computer/    VirtualOS, apps, VirtualFS, htmlSource (source tokenizer/viewer), ScreenTexture (canvas mirror on the 3D monitor), ComputerMode
  challenges/  definitions (data), ChallengeService (mock or remote validation), Room2006Mission (stage machine for room 01)
  integration/ MuseumBridge (lifecycle events, postMessage with origin check, dev mock adapter)
  data/        doors, documents, items, story (rooms/objectives/narration/hints), computer2006 (FS, websites, login)
  audio/       AudioManager (Web Audio synth; buses master/environment/interaction/narration; registerSample() to swap in recordings)
```

Design rules:
- Data drives behaviour. Doors, documents, challenges, websites and files are plain objects, so adding a room or puzzle doesn't touch the engine.
- Every system talks through `EventBus`. The 2D mode and the 3D scene share the same `GameState` and interactable ids.

## Integration with the museum

Two hosting modes:

- **Module.** Pass your own adapter:

  ```js
  import { mountCyberEscape } from './src/main.js';
  const app = await mountCyberEscape(el, {
    adapter: {
      onEvent(evt) { /* { type, payload, sessionId, challengeId, at } */ },
      async validateAnswer({ sessionId, challengeId, answer }) { /* POST to backend → { correct, hint? } */ },
      returnToMuseum() { /* router navigation */ },
    },
    config: { validationMode: 'remote', sessionId: '…' },
  });
  ```

- **Iframe.** Use `?session=…&challenge=…&origin=https://museum.example&return=https://museum.example/hall&validation=remote`.
  Events go out with `postMessage` to `origin` only. Incoming `wallet:update` messages are accepted only from that origin.

Lifecycle events:
- `challenge_started`, `room_entered`, `object_inspected`, `computer_activated`
- `puzzle_completed` (once, when the flag is validated), `flag_validated`, `cabinet_unlocked`, `key_collected`
- `door_unlocked`, `room_completed` (when the key opens the Room II door), `memory_restored`, `mission_completed`, `return_to_museum`

Reward issuance should key off the **server-side** validation of `room2006-web`, not off any of these client events. Opening the door emits `room_completed`, not a second `puzzle_completed`.

**Security model:**
- The client never grants rewards. It only reports events.
- In production (`validation=remote`), answers are checked by the backend through the adapter. The backend issues the Fragment reward once per session and challenge.
- `mock` mode compares the normalised answer with `content.flag`, or with a SHA-256 if one is configured. It is for development only.
  The Room 01 flag is deliberately discoverable on the client, because it is part of the puzzle. The backend must keep its own copy, validate independently, and refuse a second reward for the same session and challenge.
- No production endpoints or reward amounts are hard-coded.
- The "vulnerabilities" inside the fictional OS are simulated data (HTML comments, files). Nothing executes user input, and no real network calls are made.

## Swapping in real assets

- **Models.** Every builder in `src/objects/*` returns a `THREE.Group`. Replace it with a `GLTFLoader` result at the same call site in `World.js`, and keep the returned handles (`screenAnchor`, `drawers`, `leaves`…) that the systems use.
- **Textures.** `textureLibrary.get(name)` returns `{ map, normalMap, roughnessMap }`. To use PBR images, load files into the same keys before `createMaterials()`.
- **Audio.** Call `audio.registerSample('doorOpen', url)` to override any synthesised sound with a recording.
- **Reference images.** The images in `public/assets/images` are art-direction references only. Vite copies `public/` into `dist/`, which adds about 5 MB. Move them to `docs/references/` before a production build.

## Settings

- Language: FR/EN.
- Text size, subtitles, and instant computer boot.
- Camera sensitivity, invert Y, and FOV.
- Reduced motion, head bob (off by default), and menu camera effects.
- Quality: auto/low/high. This controls shadows, antialiasing, the DPR cap (1.75 or 1.0) and texture resolution (1024 or 512).
- Four volume buses: master, environment, interaction, narration.
- Performance overlay.

See [docs/ASSETS.md](docs/ASSETS.md) for the asset inventory and licences.
