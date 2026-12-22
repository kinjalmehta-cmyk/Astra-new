# Astra: hero and scroll animation

Static page, no build step. HTML, CSS, GSAP + ScrollTrigger (vendored in `js/vendor`) and one SVG for the lines.

## Run it

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Change the motion

Everything you would tune is in **`js/config.js`**:

| Section | Controls |
| --- | --- |
| `intro` | Page load. `at` = start, `for` = duration (seconds), plus ease and travel per element |
| `energy` | Lines between the hands: amplitude, speed, number of sparks, glow |
| `scroll` | `length` (scroll distance), `pinned`, `smoothing`, and a `range` in % for every step |
| `walkthrough` | When it starts, first tab, cursor speed and curve, lift, panel |
| `stages` | Panel copy and which dashboard element each tab explains |

In the browser console, `Astra.timelines.intro.restart()` replays the opening and
`Astra.timelines.intro.timeScale(0.3)` slows it down.

## Files

| File | Role |
| --- | --- |
| `index.html` | Markup, including the dashboard (live HTML, not a picture) |
| `css/styles.css` | Styles. `--s` scales the artwork, `--u` the interface, `--d` the dashboard |
| `js/layout.js` | Converts Figma coordinates to the current window; fingertip points live here |
| `js/energy.js` | Draws current, sparks and rectangle as one continuous set of lines |
| `js/hand-ascii.js` | Blinking ASCII symbols on the blue hand (settings: `handAscii` in the config) |
| `js/walkthrough.js` | Tabs, cursor, lifted card, floating panel |
| `js/main.js` | The page-load and scroll timelines |

## Behaviour

- The scene is held with `position: sticky`; the page is never scroll-jacked and the transition reverses.
- Below 768px the layout is stacked, the tags fade out and the dashboard drops its sidebar.
- With `prefers-reduced-motion` the finished dashboard frame is shown and the tabs switch without movement.
- The sky plates, hands and leaves are exported with the Figma blurs and blend modes already applied, to keep scrolling smooth.

## Before launch

- **Fonts:** the design uses Regesto Grotesk, Matter and Season Mix Medium. Their files were not available, so
  Switzer stands in for the first two and Season Mix Regular (a **trial** file) for the headline.
  Add licensed files to `assets/fonts` and update the `@font-face` rules at the top of `css/styles.css`.
  The navigation letter-spacing is adjusted so Switzer takes the same width as Regesto Grotesk. When the real font is
  in, set `--nav-tracking: .04em` and `--nav-cta-tracking: .03em`, and put `"Regesto Grotesk"` first in the `.nav__link` and `.nav__cta` fonts.
- **Copy:** the two descriptions under the hands (`index.html`) and the Exploit, Validate and Fix panel texts
  (`js/config.js`) were written for this build and need approval. Figma has Lorem Ipsum and only the Discover panel.
- **Links:** navigation and buttons point to placeholders.
