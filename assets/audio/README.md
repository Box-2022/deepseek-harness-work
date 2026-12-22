# Rain sound recordings

The four MP3 files in this folder are looped excerpts from CC0 field recordings by [conleec](https://freesound.org/people/conleec/) on Freesound. They are the only audio assets used by the viewer.

| File | Source recording | Used as |
| --- | --- | --- |
| `rain-light.mp3` | [AMB_M_City_Rain_Light.wav](https://freesound.org/s/171980/) | light-rain bed |
| `rain-medium.mp3` | [AMB_M_City_Rain_Courtyard.wav](https://freesound.org/s/171982/) | medium-rain bed |
| `rain-heavy.mp3` | [AMB_M_City_Rain_Heavy.wav](https://freesound.org/s/171981/) | heavy-rain bed |
| `rain-detail.mp3` | [AMB_M_City_Rain_Spout.wav](https://freesound.org/s/171979/) | close-up splatter layer |

All four source recordings are released under **CC0 1.0 Universal** (public domain dedication): <https://creativecommons.org/publicdomain/zero/1.0/>.

## Processing

Each loop was cut from a steady part of the original recording and made seamless with a 2.5 s equal-power crossfade at the seam. Levels were normalised conservatively, a soft limiter (tanh above 0.78 FS) prevents overload, and the result is a mono 44.1 kHz MP3 at about 160 kbps.

- light: 36 s from 1:00 of the source
- medium: 40 s from 1:00
- heavy: 40 s from 0:15
- detail: 32 s from 0:30

The viewer fetches these files with the Web Audio API (`fetch` + `decodeAudioData`); there is no build step for the audio. Switch rain levels to hear the beds crossfade and the detail layer follow the intensity.
