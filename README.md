# Everyday Hotel

A calm, single-player idle hotel manager game. Walk the cutaway hotel as the
manager, turn over messy rooms, check guests in at reception, serve breakfast,
collect the green notes from the desk, open new rooms and hire a team to keep
the hotel running on its own.

## Run locally

```bash
npm install
npm run dev -- --port 4180
```

Then open http://127.0.0.1:4180/ .

## Build a single offline file

```bash
npm run build
```

This produces one self-contained file, `dist/index.html`, with all scripts,
styles and fonts inlined. Copy that file to another computer and double-click
it to play in any modern browser, with no server or internet connection.

## Controls

- Walk: `WASD` / arrow keys, or drag with the mouse.
- Zoom the square field of view: mouse wheel (or the `-` / `+` buttons).
- Pause / menu: `Esc`.
- Interact: click rooms, reception, the cash square, breakfast counter and
  pads when the manager is standing close to them.

## Tests

```bash
npm test
```

## Screenshot

![Everyday Hotel](current-hotel.png)
