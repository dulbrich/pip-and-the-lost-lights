# Pip & the Lost Lights

Guide Pip, a little felt rabbit with a brass lantern, through three miniature worlds.
Catch three fireflies, solve the local puzzle, then bring the lights to the cottage.
Pip can fall into the pond as many times as you like. Each island is a checkpoint.

![Mossbell Brook, rendered with the game’s 3D scene](docs/mossbell.webp)

## Play on Quest 3

1. Import this repository into [Vercel](https://vercel.com/new). Use the repository root, the Vite preset, `npm run build` and output directory `dist`. No API keys or backend are needed.
2. Open the resulting **HTTPS** URL directly in Meta Quest Browser. Pick up both Touch controllers.
3. Select **VR / AR**, face the intended space, then choose **Enter VR** for the forest or **Enter AR** for passthrough. Allow the headset session if prompted. The menu shows the modes the browser reports as available.

The tabletop appears about a meter ahead and 62 cm below eye level. It stays put while you lean or walk around it. It does not scan the room or snap to furniture. Use X to bring the board back in front of you. Keep the play area clear.

| Action | Quest Touch | Desktop | Touchscreen |
| --- | --- | --- | --- |
| Move | Left stick | WASD or arrows | Thumb pad |
| Jump | A or right trigger | Space | Up arrow |
| Ring a bell or turn the mill | B or left trigger | E | Bell |
| Rotate the board | Right stick horizontally | Drag sideways | Drag sideways |
| Adjust view | Right stick vertically for height | Drag vertically for tilt, scroll to zoom | Drag vertically for tilt |
| Recenter | X | Restart from pause | Restart from pause |
| Pause or resume | Y | Esc | Pause icon |
| Next chapter | A or B after the chime | Next chapter | Next chapter |

Press B while paused in immersive mode to exit to the title. The system control for leaving an immersive session also works. Browser storage keeps unlocked chapters and the audio setting on that browser and origin. Restarting a chapter clears its checkpoint and lights.

## The three dioramas

- **Mossbell Brook** introduces jumping between stumps and ringing the brass bell to raise a bridge.
- **Ambermill Reach** has two bridge destinations. Return to the bell to turn the mill and move the crossing. A small dim firefly needs its bridge raised before it can join Pip.
- **Snowdrop Hollow** asks Pip to play a three-note lullaby. Count the dots above each bell. Each correct note lights a green jewel. Wrong notes let you start the tune again without losing fireflies.

## Development

Use Node.js 22.12+ or 24 with npm.

```sh
npm ci
npm test
npm run dev
```

For a production check, run `npm run build`, then `npm run preview`. Local loopback works for desktop play. For a headset, use an HTTPS deployment because a computer's plain HTTP LAN address generally cannot start WebXR sessions.

The game uses Three.js, WebGL 2, the WebXR Device API and Web Audio. The model, foliage, water, handcrafted props and animations are built in code. The menu art, environment panorama and material atlas are original generated images. Audio is synthesized at runtime. Fonts and textures are served from the same site.

- `src/journey.js` defines the islands, jumps, checkpoints, bridge collisions, puzzles and progression.
- `src/scene.js`, `src/scenery.js`, `src/pip.js` and `src/craft.js` build the dioramas and the character.
- `src/tabletop.js` and `src/input.js` handle headset placement, controller mapping and camera-relative movement.
- `src/main.js` connects the title, pause menu, save data and render loop.
- `test/` contains deterministic input and traversal tests. They play through each level with movement and action commands.

### Hardware checks before release

On Quest 3, check both immersive modes on the HTTPS deployment, including the permission dialog, recentering while seated and standing, rotating the board, lowering or raising it, leaving and re-entering a session, and actual frame rate. The controller tests and offscreen renders are simulations. Physical headset performance has not been measured.

The bundled licenses for Three.js, Fraunces and Nunito Sans are in [third-party notices](public/third-party-notices.txt).
