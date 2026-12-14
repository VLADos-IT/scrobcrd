# scrobcrd — Last.fm / ListenBrainz widget for GitHub and sites

Display your current **NOW TRACK**, **Obsession** or **Top Track** in GitHub README and landing pages.

## 🚀 Usage

### Badge configurator
Use the configurator to build your own badge:
https://vlados-it.github.io/scrobcrd/

Copy the following code into your `README.md` and replace `YOUR_USERNAME`:

```markdown
[![Last.fm Obsession](https://lastfm-github-profile.vercel.app/api?user=YOUR_USERNAME)](https://www.last.fm/user/YOUR_USERNAME)
```

For ListenBrainz add `&source=listenbrainz`:

```markdown
[![ListenBrainz Obsession](https://lastfm-github-profile.vercel.app/api?user=YOUR_USERNAME&source=listenbrainz)](https://listenbrainz.org/user/YOUR_USERNAME/)
```

### Configuration

| Parameter | Description                                                                    | Default      |
| :-------- | :------------------------------------------------------------------------------| :----------- |
| `user`    | Your username on the selected `source` (required)                              | -            |
| `source`  | Data source: `lastfm` or `listenbrainz`                                        | `lastfm`     |
| `bg`      | Background color (e.g. ffffff), `none` or `transparent`                        | theme        |
| `width`   | Width of the SVG in pixels (120-1000)                                          | `400`        |
| `mode`    | Display mode: `smart`, `obsession`, `top`, `recent`, `now`, `list`, `history`  | `smart`      |
| `range`   | Date range: `all`, `7day`, `1month`, `3month`, `6month`, `12month`             | `all`        |
| `theme`   | Visual theme: `default`, `violet`, `compact`, `terminal`, `retro`, `gruvbox`  | `default`    |
| `limit`   | Tracks shown when `mode=list`/`mode=history` (1-10)                            | `5`          |
| `accent`  | Color for accents (e.g. ffffff)                                                | theme        |
| `radius`  | Corner radius in pixels (0-40)                                                 | theme        |
| `cover`   | `0` hides the cover art                                                        | `1`          |
| `swap`    | `1` shows the artist first and the title second                                | `0`          |
| `anim`    | `0` turns every animation off                                                  | `1`          |

The old theme names `osx` and `xorg` still work and map to `terminal` and `gruvbox`.

### Modes

- **smart**: Tries to show your Current Obsession. If not set, shows your Top Track (most recent).

> [!WARNING]
>
> - **obsession**: Only shows Current Obsession. Displays an error if none is set.
> - **recent**: Shows your most recent track (Listening History).
> - **top**: Forces the display of "Top Track" label.
> - **now**: Shows now playing track.
> - **list**: Shows your top N tracks by playcount as a small table (`limit`, `range`).
> - **history**: Shows your last N listened tracks as a small table (`limit`).

### Themes

| Theme      | Look                                                          |
| :--------- | :------------------------------------------------------------ |
| `default`  | Dark card with a live wave, the familiar scrobcrd look        |
| `violet`   | Window with a purple title bar, matching the docs site        |
| `compact`  | Slim gradient pill                                            |
| `terminal` | Shell window with a prompt and a blinking cursor              |
| `retro`    | Classic desktop window                                        |
| `gruvbox`  | Warm palette with a top stripe                                |

With `bg=none` the `default` theme becomes transparent and follows the viewer's light or dark mode. `violet`, `retro` and `gruvbox` switch between their own light and dark palettes the same way.

Long titles scroll instead of being cut off, the equalizer and cover ring only move while a track is actually playing, and everything stays still for visitors who prefer reduced motion.

### Example

![Example](assets/scrobcrd.svg)
![Example lastfm](assets/scrobcrd_smart.svg)

### Top/Recent tracks list

```markdown
[![Last.fm Top Tracks](https://lastfm-github-profile.vercel.app/api?user=vlados14311&mode=list&limit=3)](https://www.last.fm/user/vlados14311)
```

```markdown
[![ListenBrainz Recent Tracks](https://lastfm-github-profile.vercel.app/api?user=vlados14311&mode=history&limit=3&source=listenbrainz)](https://listenbrainz.org/user/vlados14311/)
```

![List Example](assets/example_list.svg)
![History Example](assets/scrobcrd_history.svg)

## Deployment

### Self-Hosting with Docker / Podman

If you prefer to host it yourself.

1. **Build the image:**

	```bash
	podman build -t scrobcrd .
	```

2. **Run the container:**

	```bash
	podman run -d -p 3000:3000 --name scrobcrd scrobcrd
	```

	**With a Last.fm API Key (optional, used instead of page parsing):**

	```bash
	podman run -d -p 3000:3000 -e LASTFM_API_KEY=your_key --name scrobcrd scrobcrd
	```

	**With a ListenBrainz token (optional, raises rate limits on `source=listenbrainz`):**

	```bash
	podman run -d -p 3000:3000 -e LISTENBRAINZ_API_KEY=your_token --name scrobcrd scrobcrd
	```

3. **Access:**
	Your API will be available at `http://YOUR_SERVER_IP:3000/api?user=YOUR_USERNAME`.

> [!NOTE]
> **Creating Custom Themes**
>
> 1. Add the colors and sizes to `lib/render/theme.js`.
> 2. Add the window chrome to `lib/render/frames.js` (or reuse an existing one).
> 3. Add the name to `THEMES` in `lib/config.js` and use it with `&theme=NAME`.
>
> An unknown theme falls back to `default`.

### Development

```bash
npm install
npm test
npm start
node scripts/examples.js
```

`scripts/examples.js` re-renders the images in `assets/` and the gallery in `docs/themes/` from sample data. When running locally the configurator in `docs/` talks to the server on the same origin.

## Features

- **Two sources**: Last.fm and ListenBrainz, selected with `&source=`.
- **Smart Fallback**: Automatically switches to "Top Track" if no obsession is currently set.
- **Cover fallback**: If a track has no artwork on the source, the cover is looked up by artist and title.
- **Fast**: Cover art is fetched at the size it is shown, results are cached with stale-while-revalidate, and slow lookups never block the card.
- **Always an image**: Errors are drawn as a card in the chosen theme (the real status is in the `X-Scrobcrd-Status` header), so a broken lookup never leaves a broken image on a profile.
- **No API Key Required**: Works out of the box for both sources. A Last.fm key is used when present and the site is parsed otherwise; a ListenBrainz token only raises rate limits.

## TODO

- [x] Top track in range (Last.fm API key required)
- [x] Recent track mode
- [x] ListenBrainz support
- [x] Other designs
- [x] Configuration improvements
