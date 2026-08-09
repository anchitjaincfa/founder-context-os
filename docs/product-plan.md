# Founder OS product plan

## Source brief

The source is Ideabrowser's August 8, 2026 Idea of the Day: “The voice and context agent for founders.”

The product thesis is:

- Talk: a founder can speak a messy thought without opening a keyboard-first workspace.
- Route: the thought goes to an agent built for the job: PRD, offer, investor update, teardown, or founder note.
- Make: the agent returns a usable finished artifact, not a summary that creates more work.
- Compound: the source capture becomes a reviewable, source-linked update to a living business context.

The wedge is not generic voice transcription. It is the shortest trustworthy path from a thought to a deliverable, with the decisions underneath it becoming more useful over time.

## User and promise

Primary user: a solo founder or very small product team carrying product, customer, positioning, and fundraising decisions in their head.

Promise: “Say what is on your mind. Make it shippable.”

The first useful session should prove three things:

1. A founder can get from capture to a finished draft without organizing the thought first.
2. The draft shows what came from the founder versus what is an agent suggestion.
3. The founder can decide what should become durable context instead of silently trusting memory.

## MVP experience

### Home

- Today view with a one-useful-ramble prompt.
- Typed capture works everywhere.
- Voice capture requests the microphone and uses native SpeechRecognition when available.
- Demo mode makes the boundary explicit: audio is not stored, no provider is called, typed work stays in localStorage.
- A clear no-speech state offers a sample ramble or a typed fallback.
- Context health, daily rhythm, latest signal, and recent artifacts make retention legible without pretending to have a notification backend.

### Capture and routing

State transitions:

~~~
empty
  -> recording
  -> recording_silent or transcribing
  -> transcript_ready
  -> routed
  -> generating
  -> draft_ready
  -> context_review
  -> recapped
~~~

Each state is reachable through real UI interaction. The route screen shows the original capture and a suggested agent, but the founder can override it.

### Make

Five local agent adapters reuse the same pipeline:

- PRD writer: problem, user/context, scope, acceptance criteria, open questions.
- Offer architect: promise, audience, positioning, offer, proof to collect.
- Investor update: progress, what changed, why it matters, risks, next proof point.
- Competitor teardown: current alternatives, opening, comparison signals, next move.
- Founder note: signal, decision, open loop.

The flagship path is capture to PRD. The other four prove the pipeline is reusable.

### Evidence and context review

- Every extracted claim is atomic, timestamped, confidence-scored, and linked to its source capture/snippet.
- Claims have a visible status: active, needs review, superseded, or dismissed.
- New claims never silently overwrite existing claims.
- Conflict review compares an existing signal to a new signal and offers Keep new or Keep both.
- The evidence drawer labels each artifact input as grounded, inferred, or ungrounded.
- Ungrounded suggestions are shown as questions, never as hidden facts.
- A recap shows what was remembered, what decisions were surfaced, and what draft was made.

### Artifacts

- Editable text draft.
- Save edits, copy, plain-text export, pin, and delete.
- Work Created library with source-attached drafts.
- Context library with a signal ledger and decision queue.
- Scoped demo reset restores seed data rather than blanking the app.

## Architecture

- React + TypeScript + Vite.
- Dependency-light UI with lucide-react icons and CSS tokens.
- Domain model in src/types.ts.
- Seed workspace in src/data.ts.
- Pure routing, claim extraction, conflict detection, deterministic agents, health score, and reducer in src/domain.ts.
- Browser adapters and accessible UI in src/App.tsx.
- Warm paper visual system and responsive breakpoints in src/styles.css.
- localStorage key founder-os-demo-v1.
- No API keys, provider requests, server runtime, or remote database in the MVP.
- Vercel deployment is driven from the private GitHub main branch.

## Trust and privacy contract

Real in this MVP:

- State transitions.
- Source-linked claims.
- Conflict detection for the seeded audience case and keyword/overlap cases.
- Evidence labels.
- Artifact editing and persistence.
- Reset semantics.
- Accessible labels, keyboard-oriented controls, and a polite live transcript region.

Simulated or capability-dependent:

- Speech transcription depends on the browser. Unsupported or denied microphone flows are visible, not hidden.
- Agent generation is deterministic local content, not an LLM call.
- Demo streak/rhythm is presentation data, not a notification or engagement service.
- Context health is a transparent heuristic, not a semantic memory quality score.

## Acceptance criteria

- A cold visitor can use typed input to reach a copyable PRD draft.
- Every capture remains visible at the routing stage.
- The PRD includes founder-derived signal, scope, acceptance criteria, and open questions.
- Evidence drawer shows grounded and ungrounded items.
- Context review shows new atomic claims and lets the user keep or dismiss them.
- At least one conflict can be shown, compared, and resolved.
- Reloading preserves the demo workspace in localStorage.
- Reset restores the seed workspace and is clearly scoped to the demo.
- The route override path uses the same state machine as the suggested path.
- GitHub Actions runs npm test and npm run build.
- Vercel builds from main with no local checkout required.
- README states plainly what is real and simulated.
- No secrets or network calls are needed to try the experience.

## Four Claude planning debates

1. Initial adversarial review: generic voice-to-PRD is not enough; retention needs a habit loop; context needs explicit conflict/version handling.
2. Wedge review: the context ledger and provenance are the trust moat. Protect one flawless flagship path over five shallow agents.
3. Flow review: add explicit silent, too-short, ungrounded, conflict, reset, and manual-agent-override states. Test transitions, not just screens.
4. Go/no-go review: ship typed as the fully real path, keep voice honest and browser-dependent, use one state machine and one claim schema, and prioritize claims/evidence over platform breadth.

## Post-MVP roadmap

1. Real authenticated sync with retention, export, deletion, and multi-device recovery.
2. Streaming, consented STT with clear audio retention controls.
3. LLM agent adapters with structured outputs, citation spans, and eval fixtures.
4. Semantic contradiction detection, immutable claim versions, and dependency-aware merges.
5. Mobile share/Siri shortcuts, meeting/calendar capture, and daily prompts.
6. Integrations with GitHub, Linear, Notion, Slack, CRM, and investor reporting.
7. Usage/billing model and vertical agent packs or marketplace.
8. Automated Playwright coverage for the currently manual smoke path.
