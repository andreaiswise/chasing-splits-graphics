# Chasing Splits Graphics

Every post on my Substack, Chasing Splits, follows one run of my training for the 2027 NYC Marathon, and every post opens with that run's splits. This project draws those splits graphics for me.

![Splits graphic for Run #14](examples/run-14.png)

## Where it's headed

The goal is a tool that runs on its own:

1. My Apple Watch run syncs to Strava.
2. Strava notifies this program, which pulls the run's per-mile splits.
3. The program draws the graphic in the Chasing Splits design.
4. An iPhone Shortcut saves it to a "Chasing Splits" album in Photos, ready when I sit down to write.

A second Shortcut lets me redo a graphic on request, from a list of my last five runs or any date I pick.

## Status

- [x] **Phase 1: Drawing.** Turns a list of splits into a graphic.
- [ ] **Phase 2: Strava.** Pull real runs from Strava.
- [ ] **Phase 3: Online.** Run automatically whenever a new run arrives.
- [ ] **Phase 4: Shortcuts.** Save graphics to Photos, plus the "Redo splits" button.

## The design

- Transparent background, 2000 px wide, 120 px taller for each mile
- A light gray divider under the headings
- Four columns: mile, pace, elevation change and heart rate, set in DejaVu Sans Mono
- A mint green bar for each mile. The fastest mile gets the full bar, the slowest gets a quarter, and the rest scale in between.
- A dash for anything the watch didn't record, like elevation on a treadmill

All measurements live in one place (`DESIGN` in [`src/render.js`](src/render.js)), so the look can change without touching the logic.

## How it came together

I first made these by sending a screenshot of Strava's splits to an AI chatbot, which redrew them in my style. That worked, but it meant the AI was reading numbers off an image, and a misread pace would be drawn perfectly. This project skips the screenshot and draws straight from the data.

The design recipe came out of that earlier process. Rebuilding it here, I checked the new output against a graphic I'd already posted, and the text and bars line up with it to within a pixel.

Built with [Claude](https://claude.ai) as my coding partner.

## Running it yourself

You'll need [Node.js](https://nodejs.org) 20 or newer.

```
npm install
npm run examples   # draws sample graphics into examples/
npm test           # runs the automatic checks
```

## Credits

The DejaVu Sans Mono font is included under its own free license (see [`fonts/DejaVu-LICENSE.txt`](fonts/DejaVu-LICENSE.txt)). Everything else is MIT licensed.
