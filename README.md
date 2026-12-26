# Undertide

**The Town Below the Tide**: a hand-drawn seaside town that the sea took in 1957, and that you can swim through in your browser.

**Live site:** https://the-town-below-the-tide.vercel.app/

Dive from the surface, follow the old street up from the harbour, and go inside the homes. The doors were never locked.

## What to look for

- **More than 120 homes to enter**, each with its own rooms, furniture and family. Some are well kept, others have lost their doors, windows or roof.
- **Old photographs** of the families, in black and white, fading and peeling after decades under water.
- **About 1,800 sea animals**, from minnows to turtles. They swim through the alleys and the empty houses, and bolt and hide if you come too close.
- **A cemetery** on the hill, where the names match the families in the town.
- **Seven hidden finds** around the town.

## Controls

| Action | How |
| --- | --- |
| Travel through the town | Scroll |
| Look around | Drag |
| Swim | W, A, S, D |
| Go inside | Click a door, or the button that appears near one |
| Look closer | Click a photograph or an object |

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
git clone https://github.com/SenuriRT/testing.git
cd testing
npm install
npm run dev
```

Then open http://localhost:5183

To make the finished version, which goes in the `dist` folder:

```bash
npm run build
```

## How it is made

- **React** and **Three.js**, with **React Three Fiber**, built with **Vite**
- The buildings, animals, people and photographs are all generated in code. There are no 3D model or image files.
- Custom WebGL shaders give it the painted, pencil-lined look, and draw the people in the photographs
- No backend

It uses a lot of graphics power, so it runs best on a computer. Older phones may be slow. If your device is set to reduce motion, the movement is calmer.

The style is inspired by hand-painted Japanese animation. The town, its people and its story are original.
