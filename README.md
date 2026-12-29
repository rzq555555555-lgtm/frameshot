# FrameShot

Turn raw screenshots into marketing-ready shots — device frames (iPhone / MacBook / browser), gradient backgrounds, shadows — entirely in your browser. **Nothing is uploaded.** One static page.

**Live:** https://rzq555555555-lgtm.github.io/frameshot/
**Pro ($19 one-time):** https://enzorise3.gumroad.com/l/klyifv
**HN:** https://news.ycombinator.com/item?id=51104432

## Why

Every indie hacker / designer / support doc needs the same thing: a screenshot that doesn't look like a raw screenshot. The usual workflow is 10 minutes in Figma or a paid tool with an account wall. FrameShot is drag → drop → export.

## Features

- iPhone / MacBook / Browser / plain frames
- 8 gradient backgrounds + custom color
- Padding, corner radius, zoom, shadow controls
- 1x / 2x export free; **Pro ($19)**: 4x resolution, batch ZIP, no watermark
- 100% client-side: works offline, zero network calls, no account
- Paste (Ctrl+V), drag & drop, multi-image batch

## License model

Pro keys ship with the Gumroad purchase (`frameshot-pro-key-pack.txt`, 50 keys). Validation is client-side against `keys.js` (500 keys, honor system — the source is public, that's the point).

## Dev

No build step:

```sh
npx serve .
# or
python -m http.server 8080
```

## Roadmap

- [ ] WebM/GIF export for app demos
- [ ] More frames (iPad, Apple Watch, Android)
- [ ] Custom brand kits (logo + colors)
