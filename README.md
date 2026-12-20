# foobar2000 profile

My portable foobar2000 setup: layout, components, settings and a few scripts. It is
the `profile` folder of a 32-bit foobar2000 v2 install at `C:\Applications\fb2k`.

It also starts my audio pipeline (new beats, mix and master versions, publishing).
The pipeline itself is not in this repo; it lives in `O:\audio\applications\pipeline`.

## Starting foobar

Run `scripts\config\open.bat`, or a shortcut to it.

It sets `AUDIO` to the pipeline folder and then opens foobar. Opened any other way,
foobar doesn't have `AUDIO`, and the pipeline services below won't find their scripts.

## What's where

| Path | What it is |
| --- | --- |
| `scripts/config/open.bat` | Starts foobar with `AUDIO` set |
| `scripts/js/project_manager.js` | Project Manager panel, loaded by Spider Monkey Panel |
| `scripts/python/move_to_music.py` | Renames an album folder and moves it to the music library |
| `configuration/`, `config.sqlite`, `theme.fth` | foobar and component settings, saved by foobar |
| `user-components/` | 32-bit components, the ones this install uses |
| `user-components-x64/` | 64-bit components, ignored by 32-bit foobar |

## Run services

Right-click a track to run these. They are set up in **Preferences > Tools > Run services**.

| Service | What it does |
| --- | --- |
| Project Manager | Opens the full Project Manager window |
| New Beat | Creates a new project |
| New Mix Version | Next mix version of the track's project |
| New Master | Next master version of the track's project |
| Publish Master | Saves a render to the library as FLAC |
| Youtube Master | Makes a video and description from an album WAV, its `.cue` and the project's cover |
| Move To Music | Runs `move_to_music.py` on the track's folder |

New Mix Version, New Master and Publish Master only work on tracks inside
`O:\audio\projects`. For a project with no audio yet, use Project Manager.

To add a service that runs a pipeline script, keep the single quotes around `%AUDIO%`.
Without them foobar reads it as a track field:

```
cmd.exe /c start "" pythonw.exe "'%AUDIO%'\scripts\python\your_script.py" "%path%"
```

## Setting up on another PC

1. Install 32-bit foobar2000 v2 as a portable install, for example in `C:\Applications\fb2k`.
2. Clone this repo as its `profile` folder.
3. Connect the `O:` drive.
4. Install Python 3 and ffmpeg, both on the PATH, then run `pip install PySide6-Essentials`.
5. Start foobar with `open.bat`.

If the drive has another letter, change the `AUDIO` line in `open.bat`. Nothing else here
needs editing: the pipeline finds the project and library folders from its own location.

## Pipeline settings

These are in `O:\audio\applications\pipeline\scripts\config\pipeline_config.json`:

| Setting | What it does |
| --- | --- |
| `mix_daw` | DAW for new beats when you don't pick one: `fl` or `reaper` |
| `default_samplerate` | Sample rate for new sessions |
| `artist` | Artist tag on published files |

ffmpeg and REAPER are found automatically. If one isn't, add its full path, for example
`"reaper": "D:\\REAPER\\reaper.exe"`.

## Saving changes

Close foobar before committing, because it saves settings when it exits.

The media library, playlists, caches, logs and browser logins are left out of git on
purpose (see `.gitignore`), so a fresh clone starts with an empty library.
