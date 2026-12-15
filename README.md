# Moinen's SoundPad

[![Foundry VTT v13-v14](https://img.shields.io/badge/Foundry_VTT-v13--v14-f06a2f)](https://foundryvtt.com)
[![Latest release](https://img.shields.io/github/v/release/Hexnen/moinens-soundpad?label=release)](https://github.com/Hexnen/moinens-soundpad/releases/latest)

A native Foundry window for the [Tabletop Audio](https://tabletopaudio.com) SoundPads: layered ambience, one-shot
effects and music, mixed live by the GM and played on every player's client. It also turns the sound packs you have
installed into the same kind of boards, so one window holds all your table audio.

![The Tavern pad with four layers playing and the Now playing panel open](docs/images/soundpad.webp)
<sub>A pad board: each tile has loop, repeat and its own volume. The Now playing panel lists everything that is on.</sub>

## Features

| | |
|---|---|
| **33 SoundPads** | Tabletop Audio's pads as tile boards, with their categories, icons and default volumes |
| **514 Soundscapes** | The 10-minute ambiences, filterable by genre; one plays at a time |
| **Pack tabs** | PSFX, Game Audio Bundle, Michael Ghelfi, Ivan Duch and 10 more packs, read from the installed modules |
| **Per-tile control** | Loop on or off, repeat a one-shot every N seconds, a volume slider per layer |
| **Search** | Finds groups and single sounds by name across the All, SoundPads and pack tabs |
| **Broadcast** | The GM's mix plays for every player; latecomers are synced to the current mix |
| **Drag and drop** | A tile onto a playlist adds the sound; onto the map it becomes an ambient sound |
| **Integrations** | Sound Filters, interface click sounds and channel icons in the Playlists sidebar |

## Pads, soundscapes and packs

Open the window from the **Ambient Sounds** scene controls (the record icon). Click a tile to play it, click again to
stop a loop. The square button stops everything; the headphones open **Now playing**.

![Search results for "thunder" across all pads](docs/images/search.webp)
<sub>Search finds single sounds in every pad and pack; each result plays right from the list.</sub>

- **All** shows the groups of every tab together.
- **Soundscapes** are long looping ambiences; the filter picks genres.
- A pack tab appears only while that sound module is enabled in the world. Sounds are played from the installed module;
  nothing is copied.
- Sound effects and ambience use Foundry's **Environment** volume, music the **Music** volume, so each player's own
  sliders apply.

## Integrations

The gear in the window's title bar opens **SoundPad integrations**: how many pads and sounds are downloaded, which pack
tabs are on, and the links to other modules.

![The Integrations part of the gear window](docs/images/integrations.webp)
<sub>Moinen's Maps can use the local mix for weather sounds; Moinen's Sound Filters can filter one-shots and repeats too.</sub>

## Installation

In Foundry: **Add-on Modules → Install Module**, paste this manifest URL and click **Install**:

```
https://github.com/Hexnen/moinens-soundpad/releases/latest/download/module.json
```

Then enable **Moinen's SoundPad** in your world.

**Requirements**

- Foundry VTT **v13** or **v14**.
- The Tabletop Audio sound files on your Foundry server (see below). The module ships no audio.
- Optional: any of the supported sound pack modules, and [Moinen's Sound Filters](https://github.com/Hexnen/moinens-sound-filters).

## Getting started

1. Tabletop Audio's server blocks playing its files from inside Foundry, so the files must be local. Run the
   downloader once in the module's `tools` folder: `node scrape_pads.mjs --download` (Node.js required; add pad names
   to fetch only those). It saves the audio in `Data/tabletop-audio/`, outside the module, so updates never delete it.
   Soundscapes have their own downloader, see [the reference](docs/REFERENCE.md#usage).
2. Open the SoundPad from the **Ambient Sounds** scene controls.
3. Pick a pad, click a few tiles and set their volumes.
4. Leave **Broadcast to players** on (Configure Settings) so the players hear your mix.

## For module developers

Other modules reach the player through `game.modules.get("moinens-soundpad").api`: `open()` opens the window, and
`local` is a small mixing service other modules can play sounds through. The hook `tabletopAudioLocalReady` fires when it
is ready. Details, the downloader options and the old module name: [docs/REFERENCE.md](docs/REFERENCE.md).

Interface languages: English and Polish.

## Credits

Pads and soundscapes are by [Tabletop Audio](https://tabletopaudio.com). This module replays your own access to their
work for personal use and does not redistribute it; Tabletop Audio is funded by its listeners on Patreon, so please
support them. Each pack tab shows the credit of its pack.

Made by Hexnen. Bugs and ideas: [issues](https://github.com/Hexnen/moinens-soundpad/issues).
