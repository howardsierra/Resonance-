# Resonance · 0.5.1 (Native)

A music library and player inside SillyTavern, for musician RPs and anything else with a soundtrack. It comes with the Afterimage sampler as its first artist. No iframe, server plugin or preset edits.

## Install
Open Manage Extensions, use the branch icon on Resonance and select the branch this README is on, then reload the page. Avoid installing two copies. Back up your notes in Studio before switching.

Open Resonance from the bar above the message box, the wand menu, the Extensions panel or `/resonance`. Minimize with the top-right chevron to keep listening. The bar can be set to Always, While music is playing or Never in the Extensions panel.

## Your music
* **Artists.** Artist → New artist. Give each one members, a public story, a picture and a private background that only Commentary Studio reads.
* **Recordings.** Studio → choose who new recordings are by, then pick your files. Sampler filenames fill the 16 existing slots. Audio is stored in this browser only. Keep your originals: private browsing, clearing site data or changing devices can remove it.
* **Songs without a recording.** Studio → Add a song without a recording. Import a file with the same title later and it attaches to that song.
* **AI profiles.** Artist → Write a profile with AI. It works for a character, your persona, or a band that only exists in a lorebook. It reads their description and the lorebooks you leave switched on: the character's main and extra books, a book inside the card, your persona's, the chat's, and any active in every chat (off at first). Secrets should land in the private background, and you review and edit everything before saving. If the books are too long, entries about that artist and about music go first.
* **Song details.** Title, artist, album, what it is about, and whether it is unreleased.
* **Lyrics.** Paste them, load TXT or LRC files, or import a batch or a JSON pack in Studio. Timing tags are discarded.
* **Backups.** Studio exports lyrics, notes, commentary, artists and song details, and restores them. Exports from 0.1 and 0.2 restore too. A backup includes private notes, and never includes audio.

## Story
Off for every chat until you turn it on in Resonance → Story. Then the narrator knows your artists and their songs, and you choose whether characters can hear what you are playing. The page shows the exact text that is sent and its approximate size.

Your notes, commentary, private background and audio are never sent to the chat. Lyrics are sent only if you share them, and only for the song that is playing.

**Use current persona** and **Use current character** make either of you, or both, musicians. In a group chat the second switch covers everyone in it. There is nothing to upload: the narrator works from each description and makes up songs and lyrics as the story needs them, and is told to keep each writer's voice separate.

The songs are collected from this chat's markers, so they stay canon, and a swiped or deleted reply takes its songs with it. Keep Song cards on. Each song remembers who wrote it, including co-writes, who it is about, who has heard it and who has worked it out. **They are making music together** covers a producer, co-writer, engineer or player on your project, on theirs, or a record you make as equals. Songs remember those credits too. Working on a song counts as hearing it, but not as knowing who it is about.

If a card has no credit, it asks whose it is. Tap Add to library to keep a song beyond this chat.

**Starter catalog** has the sidecar write a few past songs and some history for each musician, from their descriptions and the lorebooks you leave switched on. You review them, then keep them for this chat, or keep the songs for every chat.

**Career events** lets releases, charts, reviews, tours, awards and setbacks happen, and remembers them. **What happens next?** suggests three. The one you choose goes into your message box, for you to send or not.

## Sidecar
The sidecar is the model that writes for Resonance outside the chat. Set it in Story or Studio, and change it at any time there or with `/res-sidecar profile name`:
* **Same as the chat**
* **Any Connection Manager profile**
* **My own endpoint**: any OpenAI-compatible address, with its own key and model. The key is saved unencrypted in this browser only and left out of backups. It is sent to that address through your SillyTavern server. Your saved SillyTavern keys are never sent to it.

It writes artist profiles, back catalogs, career ideas and commentary when you ask. **Let the sidecar take notes** is off until you turn it on for a chat: it then reads each new reply, with the message before it and the songs and events so far, and records songs and events the story's model did not mark. That is one extra request per reply.

## Markers
The narrator can write these markers, and so can you. Each is drawn as a card, and stays as plain text in the saved chat:

| Marker | Card |
|---|---|
| `[Resonance: Artist — Song title]` | Plays the song |
| `[Resonance lyric: Song title — line / line]` | Keep the lyrics in your library |
| `[Resonance set: Venue — Song / Song]` | Plays the set in order |
| `[Resonance new: Song title — what it is — about Name — by Artist]` | Adds it as an unreleased song. Everything after the title is optional. Credits such as `produced by Name` or `co-written by Name` go before `by Artist` |
| `[Resonance heard: Song title — Name]` | Records who has heard it |
| `[Resonance career: Name — what happened — detail]` | Records a career event |
| `[Resonance knows: Song title — Name]` | Records who knows what it is about |

**Let the scene start and change the music** plays a song by itself when a new reply starts one you have a recording of.

## With CALLBOARD
Resonance works with any preset, and reads which CALLBOARD modules are lit before each reply:
* Cue Calls: song cards get a STANDBY cue. The Program: they are listed in it.
* Fame Engine, press and social panels: they use your real titles, and do not know about unreleased songs unless one leaks.
* Private Scenes: decides who has heard unreleased music.
* Impersonate: the narrator may show your persona writing and performing. Otherwise it only makes up the songs, and what your persona does stays with you.
* Pure HTML: markers go between artifacts.

Nothing in CALLBOARD needs to change. The CALLBOARD Suite extension is not required.

## Commentary Studio
Liner notes → Open director’s edition. It writes with the sidecar, or a connection profile you choose for that song. Review the outgoing text before generating. The provider may charge for generation. Every draft waits for you to approve or reject it.

## Slash commands
`/resonance` · `/res-play title` · `/res-pause` · `/res-next` · `/res-sidecar profile name` · `/res-now`

## Tests
Run `node test.mjs`. DOM, media decoding, IndexedDB and Connection Manager are simulated. Set SAMPLER_DIR to an extracted Afterimage directory with trailing slash to use real files.
