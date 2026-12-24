# Quiet Mission Control

A calm wireframe wallpaper for [Lively Wallpaper](https://www.rocksdanister.com/lively/). Contour lines hug the edge of the screen and three wireframe columns show CPU, RAM and GPU load. Everything breathes slowly when idle, then tightens and brightens under load. The current track sits on a hairline at the bottom.

**Preview:** https://krugou.github.io/quiet-mission-control/

## Install

Download [quiet-mission-control.zip](https://krugou.github.io/quiet-mission-control/quiet-mission-control.zip) and drag it into the Lively window.

You can also add the preview address in Lively as a URL, but Lively does not send system data, track information or settings to URL wallpapers. You get the idle animation only. Settings can then be given in the address, using the names below:

```
https://krugou.github.io/quiet-mission-control/?accentColor=%23d8b48a&lineOpacity=70&showGpu=0
```

## Settings

Right-click the wallpaper in Lively and choose Customise.

| Name | Default | Effect |
| --- | --- | --- |
| `accentColor` | `#AEC2C9` | Color of lines and text |
| `lineOpacity` | 55 | Line brightness, percent |
| `sensitivity` | 100 | How strongly and quickly the geometry reacts, percent |
| `showCpu`, `showRam`, `showGpu`, `showNowPlaying` | on | Show or hide each readout |
| `bottomInset` | 52 | Space kept clear for the taskbar, in pixels |

## Good to know

- Lively does not report playback position or track length. The track line shows time since the track appeared: half full at two minutes, then slowing. It is not the real position.
- Rendering stops when Lively pauses the wallpaper, for example behind a fullscreen game.
- In a normal browser the page runs on simulated data and says so.

## Develop

```
npm install
npm run dev
npm run build
```

Pushes to `main` deploy to GitHub Pages.
