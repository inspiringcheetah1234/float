# Float AI website

The site for [float.pk](https://float.pk). Plain HTML, CSS and JavaScript: no build step, no accounts, no trackers. Every library and font is in this folder.

## Run it

The page loads its scripts as modules, so it needs a small web server. Opening `index.html` directly only shows the plain version.

```bash
npx serve floatai
```

## Put it live on Vercel

Import this repository, set **Root Directory** to `floatai`, leave the framework as **Other** and the build command empty, then add the `float.pk` domain to the project.

## Change things

| What | Where |
| --- | --- |
| Headlines, services, contact details | `index.html` |
| Events in "One day on Float" | the `<ol id="feed">` list in `index.html`; if a time changes, adjust `TIME` in `js/day.js` so the scroll pauses on it |
| WhatsApp number | `NUMBER` in `js/contact.js`, plus the `wa.me` and `tel:` links in `index.html` |
| Problems people can pick, and the message they write | `PICKS` in `js/contact.js` |
| Messages, sheets and screens in the 3D scene | `js/cards.js` (figures are examples) |
| Colours, type and spacing | the top of `css/site.css` |

## How it fits together

- `js/scene.js` is the 3D story. 801 tiles are pulled into three plates, and the camera lands on the one angle where those plates are exactly the Float mark. Scroll drives it.
- `js/day.js` turns scroll into a time of day: clock, sky and events.
- `js/footer.js` draws the logo in tiles that move away from the pointer.
- `js/main.js` runs the single scroll and animation loop.

Visitors with reduced motion switched on, no WebGL or no JavaScript get the same content as a normal page.

Libraries: three.js r170 and Lenis 1.1.18 (MIT), Montserrat (SIL Open Font License). Licences are next to the files.
