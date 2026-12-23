# The Heat Within

A scroll-driven documentary about urban heat in Ahmedabad, made to be presented live in place of slides.

## Open it

The film needs a web server, because browsers block its pictures when `index.html` is opened directly from a folder:

```
python3 -m http.server 8000
```

Then open http://localhost:8000. GitHub Pages also works (Settings, Pages, deploy from this branch).

## Present it

| Key | What it does |
| --- | --- |
| Right arrow, Space, Page Down | Play to the next moment (clickers send these keys) |
| Left arrow, Page Up | Go back |
| 1 to 7 | Jump to a chapter |
| Home, End | Start, credits |
| F | Full screen |
| S | Sound on or off |

Only the opening film travels between moments. Between chapter slides, matching parts glide into each other (View Transitions; older browsers cut straight across).

## Slides

- `The-Heat-Within.pptx`: 10 slides, the film plays behind every one, text fades in by itself, speaker notes included.
- `The-Heat-Within-movie.mp4`: the same 10 slides as a self-running film, no sound.
- `The-Heat-Within-10-slides.pdf`: still version.
- `The-Heat-Within-speaking-script.pdf`: six-minute script for six speakers, timed to the website.

## What is in it

- `js/film.js`, `js/shaders.js`: the opening film, drawn with WebGL2. No libraries.
- `assets/film/`: a moving shot for each chapter slide, cut from the opening film.
- `js/main.js`: scrolling, chapters, presenter keys, charts and maps.
- `js/sound.js`: wind, hum and fire, made in the browser.
- `assets/`: photographs, footage, satellite images and fonts, all free to use.

Sources and licences are listed in the credits at the end of the page. The fire figure is a simulated visual metaphor. It is not scientific evidence.
