# bot-engine

Procedural SVG avatar engine for animated bot marks. It runs in the browser with no runtime dependencies and renders 28 shapes, 53 motion states, and 9 eye expressions using spring physics and 3D eye projection.

![Animated bot states](assets/bots.gif)

Live demo: [current.github.io/bot-engine](https://current.github.io/bot-engine/)

## Demo

[![bot-engine demo](assets/preview.png)](https://current.github.io/bot-engine/)

To run it locally, serve the repository root over HTTP so ES modules load:

```bash
npm run dev
```

Open `http://127.0.0.1:4180/`.

## Usage

```js
import {
  createBotMark,
  shapeToBody,
  makeAppearance,
  fillScale,
} from "./src/bot-engine.js";

const size = 96;
const host = document.createElement("span");
host.style.cssText = `display:inline-block;position:relative;width:${size}px;height:${size}px`;

const canvas = document.createElement("span");
const pct = `${fillScale(0.6) * 100}%`;
canvas.style.cssText = `position:absolute;left:50%;top:50%;width:${pct};height:${pct};transform:translate(-50%,-50%);pointer-events:none`;
host.appendChild(canvas);
document.body.appendChild(host);

const bot = createBotMark({
  id: "bot-1",
  body: shapeToBody("blob"),
  appearance: makeAppearance("#2A92FE"),
  state: "idle",
  size,
  isFollowingPointer: true,
  gazeStyle: "spring",
});

const detach = bot.attach({ host, canvas });
```

## API

`createBotMark(options)` returns a controller with these methods:

- `attach({ host, canvas })` mounts the SVG renderer and returns a cleanup function.
- `update(partialOptions)` changes `body`, `appearance`, `state`, `size`, `isPlaying`, `isEmphasized`, or `isFollowingPointer`.
- `setState(name)` switches to one of the 53 built-in states (`idle`, `thinking`, `searching`, `streaming`, `working`, `coding`, `sleeping`, `celebrate`, `orbit`, `radar`, and others).
- `setBody(body)` morphs to another shape (`blob`, `squircle`, `cloud`, `hex`, `star`, `heart`, and 22 more via `shapeToBody`).
- `setExpression(name, { isThroughBlink })` switches between `neutral`, `happy`, `surprised`, `sad`, `sleepy`, `squinted`, `calm`, `inspecting`, and `confused`.
- `poke(kind, { turns })` plays a one-shot gesture: `bounce`, `nod`, or `spin`.
- `blink()` triggers a blink.
- `look(direction)` turns toward `left`, `right`, `up`, `down`, or `center`.
- `gaze([x, y] | null)` sets a normalized gaze target from `-1` to `1`.

## Files

- `src/bot-engine.js`: core geometry, spring simulation, state clips, and SVG DOM patcher.
- `index.html` and `demo/`: interactive browser page covering every shape, state, expression, color, and group layout.
- `assets/`: README preview image and animated GIF.
