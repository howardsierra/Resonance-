# Resonance · Native preview 0.2.1

A SillyTavern UI extension for the Afterimage sampler. No iframe, server plugin, or preset edits. This is a test build.

## Try it
If the sampler is already installed, open Manage Extensions, use the branch icon on Resonance, select **native-preview**, then reload. Use **main** to return to the original prototype. Avoid installing both copies. Back up existing notes in Studio before switching.

* Open Resonance through the wand, Extensions panel or floating button. Minimize with the top-right chevron to keep listening.
* In Studio, import one or more MP3s from the extracted sampler. Repeat for Bonus. Matching filenames populate 16 existing slots. Other recordings are treated as additional Afterimage tracks. Import the same filename to replace it. Audio is stored in IndexedDB on this browser and origin. Keep your original files. Private browsing, clearing site data, storage eviction or changing devices can remove access.
* Studio → Import lyrics accepts multiple TXT/LRC files or a JSON array of records with file, lyrics and optional with_cues fields. Choose cues before picking a JSON file. Complete basenames are matched case-insensitively. Duplicates are skipped and replacements require confirmation.
* Select Lyrics to paste lyrics or load TXT or LRC files. Timing tags are discarded when saving. Select Annotate a line to prefill Commentary Studio.
* Open Liner notes → Open director’s edition → Commentary Studio. Choose a configured SillyTavern Connection Manager profile. Review the outgoing text before generating. The selected provider receives your chosen inputs and optional lyrics. It may charge for generation. No automatic calls, audio analysis or chat scraping. Add listening observations in Facts. Review, edit and approve or reject each draft. Approval updates this booklet only.
* From Now Playing, Insert in chat draft places a plain text reference in the composer. Send it yourself. Matching chat markers get a button to open the corresponding local recording. No audio, notes or private commentary are attached.
* Notes, lyrics, AI drafts and profile selections use the prototype’s local storage by recording filename. Public and director views are display filters, shared across chats and accounts in this browser on this origin. Keep sensitive data out of shared browsers. The JSON export includes private notes and drafts. It does not include audio.

## Scope
Preset-independent. No automatic CALLBOARD hooks, private scene filtering, cloud audio storage, music streaming services or simulated industry yet. The bundled artwork and catalog are from the sampler. No MP3s or lyrics are bundled.

## Smoke tests
Run node test.mjs with Node 24. DOM, media decoding, IndexedDB and Connection Manager are simulated. Set SAMPLER_DIR to an extracted Afterimage directory with trailing slash to exercise real file selection. Live testing on iPhone and a configured ST instance is still needed.
