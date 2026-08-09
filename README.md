# Founder OS

A voice-first Founder OS that turns messy thoughts into finished work, then remembers the useful decisions underneath them.

This is a private, no-backend demo built from the latest Ideabrowser brief: “The voice and context agent for founders.” The wedge is not transcription by itself. It is the loop from capture to a usable artifact to a reviewable, source-linked context update.

## What is real vs. simulated

The state machine, routing, context-claim schema, conflict queue, evidence drawer, editable artifacts, local persistence, and reset flow are real browser interactions. Voice transcription is honest about its limits: it uses the browser’s native speech recognition when available and otherwise exposes a real no-speech state with a sample fallback. The five agent outputs are deterministic local adapters, not network-connected LLM calls. No secrets, server, or provider request is needed.

## Product flow

1. Capture a thought by typing or using the microphone.
2. Route it to a PRD writer, offer architect, investor update, competitor teardown, or founder note.
3. Edit the finished artifact and inspect its evidence drawer.
4. Review the atomic context claims and any conflicts before saving them.
5. Keep going: the next artifact starts with a more specific context file.

## Local development

Requirements: Node 20+.

Run npm install, then npm run dev. Use npm test for the domain tests and npm run build for the production build.

## Architecture

- src/types.ts — domain contracts and action types.
- src/data.ts — clearly marked demo seed workspace.
- src/domain.ts — routing, deterministic agents, claim extraction, conflict detection, health score, and reducer.
- src/App.tsx — accessible responsive UI and browser adapters.
- src/styles.css — visual system: warm paper, moss signal color, calm state transitions.

The app stores the workspace under founder-os-demo-v1 in localStorage. Reset is scoped to that demo namespace and restores the seeded workspace.

## Intentional next steps

- Add authenticated sync with retention/export/delete controls.
- Replace the native speech adapter with streaming, consented STT.
- Add an LLM adapter with structured claims and citation spans.
- Improve semantic contradiction detection and show a version history for each claim.
- Add real mobile share/Siri shortcuts, calendar/meeting capture, usage billing, and vertical agent packs.

## Verification

The tests cover routing, source-linked claims, conflict detection, evidence labels, reducer transitions, persistence invariants, and reset behavior. The GitHub Actions workflow runs tests and a production build on every push.


Deployment target: Vercel.
