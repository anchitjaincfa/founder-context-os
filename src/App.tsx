import { useEffect, useReducer, useRef, useState } from 'react'
import {
  ArrowRight, BookOpen, Check, CheckCircle2, ChevronRight, CircleAlert, Clipboard,
  Clock3, Copy, FileText, GitBranch, History, Keyboard, Lightbulb, LockKeyhole,
  Menu, Mic, MoreHorizontal, PanelRight, Pin, Plus, RotateCcw, Save, ShieldCheck,
  Sparkles, Target, Trash2, WandSparkles, X,
} from 'lucide-react'
import { AGENTS, getContextHealth, reducer, routeTranscript } from './domain'
import { createSeedState } from './data'
import type { AgentId, Artifact, ContextClaim, WorkspaceState } from './types'

const STORAGE_KEY = 'founder-os-demo-v1'
const SAMPLE_RAMBLE = 'I want to ship a calmer weekly planning flow for founders. The first version should turn a messy voice note into a clear build brief, and I want to test it with ten people in a private beta.'

function loadState(): WorkspaceState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw) as WorkspaceState
  } catch {}
  return createSeedState()
}
function compact(text: string, length = 100) { return text.length > length ? text.slice(0, length).trim() + '…' : text }
function relative(date: string) { const minutes = Math.max(1, Math.floor((Date.now() - new Date(date).getTime()) / 60000)); return minutes < 60 ? minutes + 'm ago' : minutes < 1440 ? Math.floor(minutes / 60) + 'h ago' : Math.floor(minutes / 1440) + 'd ago' }
function stepFor(flow: WorkspaceState['flowState']) {
  if (['recording', 'recording_silent', 'transcribing', 'transcript_ready'].includes(flow)) return 0
  if (['routed', 'generating'].includes(flow)) return 1
  if (flow === 'draft_ready') return 2
  if (['context_review', 'recapped'].includes(flow)) return 3
  return 0
}

function App() {
  const [state, dispatch] = useReducer(reducer, undefined, loadState)
  const [input, setInput] = useState('')
  const [notice, setNotice] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [micReady, setMicReady] = useState(false)
  const media = useRef<MediaRecorder | null>(null)
  const audioStream = useRef<MediaStream | null>(null)
  const speech = useRef<{ stop: () => void } | null>(null)
  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)) }, [state])
  useEffect(() => {
    if (state.flowState !== 'recording') { setElapsed(0); return }
    const started = Date.now()
    const timer = window.setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 1000)
    return () => window.clearInterval(timer)
  }, [state.flowState])
  useEffect(() => { if (!notice) return; const timer = window.setTimeout(() => setNotice(''), 4200); return () => window.clearTimeout(timer) }, [notice])

  const health = getContextHealth(state)
  const activeArtifact = state.artifacts.find((item) => item.id === state.lastGeneratedArtifactId) || state.artifacts[0]
  function startVoice() {
    dispatch({ type: 'START_CAPTURE', mode: 'voice' })
    setMicReady(false)
    if (!navigator.mediaDevices?.getUserMedia) { setNotice('Microphone access is not available here. Try a typed ramble instead.'); return }
    navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
      setMicReady(true)
      if ('MediaRecorder' in window) { const recorder = new MediaRecorder(stream); audioStream.current = stream
        media.current = recorder; recorder.start() }
      const w = window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any }
      const Recognition = w.SpeechRecognition || w.webkitSpeechRecognition
      if (Recognition) {
        const recognition = new Recognition()
        recognition.continuous = true
        recognition.interimResults = true
        recognition.onresult = (event: any) => { let text = ''; for (let i = 0; i < event.results.length; i += 1) text += event.results[i][0].transcript + ' '; dispatch({ type: 'SET_TRANSCRIPT', text }) }
        speech.current = recognition
        recognition.start()
      }
    }).catch(() => setNotice('Mic permission was declined. The typed path is ready whenever you are.'))
  }
  function stopVoice() {
    media.current?.stop()
    audioStream.current?.getTracks().forEach((track) => track.stop())
    speech.current?.stop()
    audioStream.current = null
    media.current = null
    speech.current = null
    dispatch({ type: 'STOP_CAPTURE' })
    if (!state.transcript.trim()) setNotice('No words came through. Try the sample ramble to preview the flow.')
  }
  function processTyped(value = input) {
    const text = value.trim()
    if (text.length < 12) { setNotice('Give the thought a little more signal — one or two sentences is plenty.'); return }
    setInput('')
    dispatch({ type: 'START_CAPTURE', mode: 'text' })
    window.setTimeout(() => dispatch({ type: 'SET_TRANSCRIPT', text }), 180)
    window.setTimeout(() => dispatch({ type: 'STOP_CAPTURE' }), 420)
    window.setTimeout(() => dispatch({ type: 'SET_TRANSCRIPTION', text, durationSeconds: 20 }), 760)
  }
  function sampleVoice() {
    dispatch({ type: 'START_CAPTURE', mode: 'voice' })
    window.setTimeout(() => dispatch({ type: 'SET_TRANSCRIPT', text: SAMPLE_RAMBLE }), 180)
    window.setTimeout(() => dispatch({ type: 'STOP_CAPTURE' }), 420)
    window.setTimeout(() => dispatch({ type: 'SET_TRANSCRIPTION', text: SAMPLE_RAMBLE, durationSeconds: 28 }), 760)
  }
  function chooseAgent(agentId: AgentId) { dispatch({ type: 'SET_ROUTE', agentId }); window.setTimeout(() => dispatch({ type: 'GENERATE' }), 720) }
  function copy(text: string) { navigator.clipboard?.writeText(text).then(() => setNotice('Copied to clipboard.'), () => setNotice('Select the text and copy it from your browser.')) }
  function exportDraft(artifact: Artifact) {
    const blob = new Blob([artifact.content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = artifact.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.txt'
    link.click()
    URL.revokeObjectURL(url)
    setNotice('Exported a plain-text draft.')
  }
  function resetDemo() {
    if (window.confirm('Reset only this Founder OS demo workspace to the original sample data?')) { dispatch({ type: 'RESET_DEMO' }); setNotice('Demo workspace reset. Your local work is gone from this browser.') }
  }

  const flow = state.flowState !== 'empty'
  return <div className="app-shell">
    <a className="skip-link" href="#main">Skip to content</a>
    <Sidebar state={state} dispatch={dispatch} open={menuOpen} close={() => setMenuOpen(false)} reset={resetDemo} />
    <div className="page-shell">
      <header className="topbar"><button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMenuOpen(true)}><Menu size={18} /></button><div className="crumb"><span className="eyebrow">FOUNDER OS</span><span className="crumb-separator">/</span><span>{state.view === 'home' ? 'Today' : state.view === 'context' ? 'My context' : 'Work created'}</span></div><div className="topbar-actions"><span className="privacy-badge"><LockKeyhole size={13} /><span>Demo mode</span></span><button className="avatar" aria-label="Profile">AJ</button></div></header>
      {notice && <div className="toast" role="status"><CheckCircle2 size={16} />{notice}</div>}
      <main id="main" className="content-wrap">
        {flow ? <Flow state={state} dispatch={dispatch} input={input} setInput={setInput} processTyped={processTyped} startVoice={startVoice} stopVoice={stopVoice} sampleVoice={sampleVoice} chooseAgent={chooseAgent} artifact={activeArtifact} health={health} elapsed={elapsed} micReady={micReady} copy={copy} exportDraft={exportDraft} notice={setNotice} /> :
          state.view === 'context' ? <ContextPage state={state} health={health} /> :
          state.view === 'artifacts' ? <ArtifactsPage state={state} dispatch={dispatch} copy={copy} exportDraft={exportDraft} /> :
          <Home state={state} dispatch={dispatch} input={input} setInput={setInput} processTyped={processTyped} startVoice={startVoice} health={health} />}
      </main>
    </div>
  </div>
}

function Sidebar({ state, dispatch, open, close, reset }: { state: WorkspaceState; dispatch: React.Dispatch<import('./types').Action>; open: boolean; close: () => void; reset: () => void }) {
  const items = [{ id: 'home' as const, label: 'Today', icon: Sparkles }, { id: 'context' as const, label: 'My context', icon: GitBranch }, { id: 'artifacts' as const, label: 'Work created', icon: FileText }]
  const conflictCount = state.conflicts.filter((item) => item.status === 'open').length
  return <>{open && <button className="mobile-scrim" aria-label="Close navigation" onClick={close} />}<aside className={'sidebar' + (open ? ' mobile-open' : '')}><div className="brand-row"><div className="brand-mark"><WandSparkles size={17} /></div><div><strong>Founder OS</strong><span>Make the signal useful.</span></div><button className="icon-button sidebar-close" aria-label="Close navigation" onClick={close}><X size={17} /></button></div><div className="demo-card"><div className="demo-card-top"><span className="status-dot" /> PRIVATE DEMO</div><p>Nothing leaves this browser. Notes stay in local storage.</p><button className="text-link" onClick={reset}><RotateCcw size={13} /> Reset sample</button></div><nav className="side-nav" aria-label="Main navigation">{items.map(({ id, label, icon: Icon }) => <button key={id} className={'nav-item' + (state.view === id && state.flowState === 'empty' ? ' active' : '')} onClick={() => { dispatch({ type: 'SET_VIEW', view: id }); close() }}><Icon size={17} /><span>{label}</span>{id === 'context' && conflictCount > 0 && <span className="nav-count">{conflictCount}</span>}</button>)}</nav><div className="sidebar-bottom"><div className="sidebar-rule" /><div className="mini-profile"><div className="avatar small">AJ</div><div><strong>Anchit's workspace</strong><span>Personal context</span></div><MoreHorizontal size={17} /></div><div className="sidebar-footer"><ShieldCheck size={13} /> Designed for honest prototypes</div></div></aside></>
}

function Home({ state, dispatch, input, setInput, processTyped, startVoice, health }: { state: WorkspaceState; dispatch: React.Dispatch<import('./types').Action>; input: string; setInput: (value: string) => void; processTyped: (value?: string) => void; startVoice: () => void; health: number }) {
  return <div className="dashboard-grid"><section className="main-column"><div className="hero-copy"><div className="eyebrow accent">SATURDAY, AUGUST 9</div><h1>Say what is on your mind.<br /><em>Make it shippable.</em></h1><p>Founder OS turns a messy voice note into a useful draft, then remembers the decisions underneath it.</p></div><section className="capture-card"><div className="capture-card-top"><span className="status-chip"><span className="pulse-dot" /> READY WHEN YOU ARE</span><span className="capture-hint"><Keyboard size={14} /> ⌘ + Enter to send</span></div><textarea value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') processTyped() }} placeholder="What are you trying to figure out, decide, or ship?" aria-label="Type a founder ramble" /><div className="capture-actions"><button className="mic-button" onClick={startVoice}><Mic size={19} /> Talk instead</button><button className="primary-button" onClick={() => processTyped()}>Process this thought <ArrowRight size={17} /></button></div><p className="caption"><LockKeyhole size={13} /> Demo mode: audio is never stored. Typed notes stay in this browser.</p></section><div className="section-heading"><div><span className="eyebrow">YOUR RHYTHM</span><h2>One useful ramble a day</h2></div><span className="streak"><b>3</b> day signal</span></div><div className="rhythm-card"><div className="rhythm-icon"><Clock3 size={18} /></div><div><strong>Keep the thread warm.</strong><p>Your context is most useful when it hears from you regularly.</p></div><div className="week-dots">{['M','T','W','T','F','S','S'].map((day, index) => <span key={day + index} className={index < 5 ? 'done' : index === 5 ? 'today' : ''}>{index < 5 ? <Check size={12} /> : day}</span>)}</div></div><div className="section-heading compact-heading"><div><span className="eyebrow">RECENTLY MADE</span><h2>Work from your signal</h2></div><button className="text-link" onClick={() => dispatch({ type: 'SET_VIEW', view: 'artifacts' })}>See all <ChevronRight size={14} /></button></div><div className="artifact-list">{state.artifacts.slice(0, 3).map((item) => <ArtifactRow key={item.id} artifact={item} onOpen={() => dispatch({ type: 'SET_VIEW', view: 'artifacts' })} />)}</div></section><aside className="right-column"><ContextHealth state={state} health={health} onOpen={() => dispatch({ type: 'SET_VIEW', view: 'context' })} /><div className="side-card"><div className="card-heading"><span className="eyebrow">THE LAST SIGNAL</span><History size={16} /></div><p className="signal-quote">“{compact(state.captures[0]?.text || 'Your first useful signal is waiting.', 150)}”</p><span className="muted-line">{relative(state.captures[0]?.createdAt || new Date().toISOString())} · {state.captures[0]?.mode === 'voice' ? 'voice capture' : 'typed capture'}</span></div><div className="side-card prompt-card"><div className="prompt-orb"><Lightbulb size={17} /></div><span className="eyebrow">TRY THIS</span><h3>What changed since yesterday?</h3><p>A good ramble often starts with the thing that is slightly different.</p><button className="secondary-button full" onClick={() => setInput('What changed since yesterday is…')}>Use prompt <ArrowRight size={15} /></button></div></aside></div>
}

function ContextHealth({ state, health, onOpen }: { state: WorkspaceState; health: number; onOpen: () => void }) {
  const review = state.claims.filter((item) => item.status === 'needs-review').length
  const conflicts = state.conflicts.filter((item) => item.status === 'open').length
  return <div className="side-card context-health"><div className="card-heading"><span className="eyebrow">CONTEXT HEALTH</span><span className="health-number">{health}%</span></div><div className="health-bar"><span style={{ width: health + '%' }} /></div><p>Your context is getting more specific. {conflicts ? 'One audience decision needs your eye.' : 'Keep adding signal to sharpen the next draft.'}</p><div className="health-meta"><span><b>{state.claims.filter((item) => item.status === 'active').length}</b> active signals</span><span><b>{review}</b> to review</span></div><button className="secondary-button full" onClick={onOpen}>Open context <ArrowRight size={15} /></button></div>
}
function ArtifactRow({ artifact, onOpen }: { artifact: Artifact; onOpen: () => void }) { return <button className="artifact-row" onClick={onOpen}><div className="artifact-icon"><FileText size={16} /></div><div className="artifact-row-body"><div className="row-title"><strong>{artifact.title}</strong>{artifact.pinned && <Pin size={13} fill="currentColor" />}</div><span>{AGENTS[artifact.agentId].short}</span></div><div className="row-right"><span>{relative(artifact.updatedAt)}</span><ChevronRight size={15} /></div></button> }

function Flow({ state, dispatch, input, setInput, processTyped, startVoice, stopVoice, sampleVoice, chooseAgent, artifact, health, elapsed, micReady, copy, exportDraft, notice }: { state: WorkspaceState; dispatch: React.Dispatch<import('./types').Action>; input: string; setInput: (value: string) => void; processTyped: (value?: string) => void; startVoice: () => void; stopVoice: () => void; sampleVoice: () => void; chooseAgent: (agentId: AgentId) => void; artifact: Artifact; health: number; elapsed: number; micReady: boolean; copy: (text: string) => void; exportDraft: (artifact: Artifact) => void; notice: (value: string) => void }) {
  const step = stepFor(state.flowState)
  const labels = ['Capture', 'Route', 'Make', 'Remember']
  const claims = state.lastGeneratedClaimIds.map((id) => state.claims.find((claim) => claim.id === id)).filter((claim): claim is ContextClaim => Boolean(claim))
  return <div className="flow-shell"><div className="flow-top"><button className="back-link" onClick={() => dispatch({ type: 'RESET_DEMO' })}><RotateCcw size={14} /> Start over</button><div className="stepper" aria-label="Capture progress">{labels.map((label, index) => <div key={label} className={'step ' + (index < step ? 'complete' : index === step ? 'current' : '')}><span>{index < step ? <Check size={12} /> : index + 1}</span>{label}</div>)}</div><span className="flow-mode"><LockKeyhole size={13} /> local demo</span></div>{state.flowState === 'recording' && <Recording elapsed={elapsed} transcript={state.transcript} onStop={stopVoice} onType={() => { dispatch({ type: 'RESET_DEMO' }); setInput(state.transcript) }} micReady={micReady} />}{state.flowState === 'recording_silent' && <Silent onSample={sampleVoice} onType={() => { dispatch({ type: 'RESET_DEMO' }); notice('Type your thought on the Today screen, then process it.') }} />}{state.flowState === 'transcribing' && <Progress label="Making a clean transcript" detail="Keeping your words close to the source." />}{state.flowState === 'transcript_ready' && <RouteScreen transcript={state.transcript} suggested={routeTranscript(state.transcript)} onChoose={chooseAgent} />}{(state.flowState === 'routed' || state.flowState === 'generating') && <Progress label={state.flowState === 'routed' ? 'Routing your signal' : 'Making the first draft'} detail={state.activeAgentId ? AGENTS[state.activeAgentId].description : 'Choosing the shortest path to something useful.'} />}{state.flowState === 'draft_ready' && <ArtifactScreen state={state} dispatch={dispatch} artifact={artifact} claims={claims} copy={copy} exportDraft={exportDraft} />}{state.flowState === 'context_review' && <ReviewScreen state={state} dispatch={dispatch} health={health} />}{state.flowState === 'recapped' && <Recap state={state} dispatch={dispatch} />}</div>
}
function Recording({ elapsed, transcript, onStop, onType, micReady }: { elapsed: number; transcript: string; onStop: () => void; onType: () => void; micReady: boolean }) { return <div className="center-stage"><span className="eyebrow accent">{micReady ? 'LISTENING' : 'MIC CHECK'}</span><h1>Let it be messy.</h1><p className="stage-lede">Walk, pace, or stare out the window. The useful part is getting the thought out.</p><div className="record-orb active"><div className="orb-ring" /><Mic size={30} /><span className="recording-pulse" /></div><div className="timer">00:{String(elapsed).padStart(2, '0')}</div><div className="live-transcript" aria-live="polite">{transcript || 'Capturing… your words will appear here when the browser supports live speech.'}</div><div className="stage-actions"><button className="primary-button stop-button" onClick={onStop}><span className="stop-square" /> Stop and make something</button><button className="text-link" onClick={onType}><Keyboard size={14} /> Type instead</button></div><p className="caption"><LockKeyhole size={13} /> Audio is used only for this session and is not stored.</p></div> }
function Silent({ onSample, onType }: { onSample: () => void; onType: () => void }) { return <div className="center-stage"><span className="eyebrow attention">NO WORDS CAPTURED</span><h1>Nothing to force.</h1><p className="stage-lede">The browser did not return a transcript. Use the sample to see the whole flow, or switch to text.</p><div className="empty-state-icon"><Mic size={25} /></div><div className="stage-actions"><button className="primary-button" onClick={onSample}>Use a sample ramble <ArrowRight size={16} /></button><button className="secondary-button" onClick={onType}>Type instead</button></div><span className="caption">This is a real no-speech state, not a silent success.</span></div> }
function Progress({ label, detail }: { label: string; detail: string }) { return <div className="center-stage"><span className="eyebrow accent">IN PROGRESS</span><div className="progress-orb"><Sparkles size={27} /></div><h1>{label}</h1><p className="stage-lede">{detail}</p><div className="loading-line"><span /></div><span className="caption">This demo simulates the wait so the handoff feels tangible.</span></div> }
function RouteScreen({ transcript, suggested, onChoose }: { transcript: string; suggested: AgentId; onChoose: (agentId: AgentId) => void }) { return <div className="route-stage"><div className="route-header"><div><span className="eyebrow accent">ROUTE</span><h1>Where should this thought go?</h1><p>The suggested path is a starting point. You stay in charge.</p></div><div className="route-spark"><GitBranch size={22} /></div></div><div className="transcript-card"><span className="eyebrow">SOURCE CAPTURE</span><p>“{transcript}”</p><span className="muted-line"><Clock3 size={13} /> Just now · source stays attached</span></div><div className="agent-grid">{(Object.keys(AGENTS) as AgentId[]).map((id) => <button key={id} className={'agent-option ' + (id === suggested ? 'suggested' : '')} onClick={() => onChoose(id)}><div className="agent-option-top"><span className="agent-glyph">{id === 'prd' ? <Clipboard size={16} /> : id === 'investor' ? <Target size={16} /> : id === 'landing' ? <Sparkles size={16} /> : id === 'teardown' ? <GitBranch size={16} /> : <BookOpen size={16} />}</span>{id === suggested && <span className="suggested-label">suggested</span>}</div><strong>{AGENTS[id].label}</strong><span>{AGENTS[id].short}</span><ChevronRight size={15} /></button>)}</div></div> }
function ArtifactScreen({ state, dispatch, artifact, claims, copy, exportDraft }: { state: WorkspaceState; dispatch: React.Dispatch<import('./types').Action>; artifact: Artifact; claims: ContextClaim[]; copy: (text: string) => void; exportDraft: (artifact: Artifact) => void }) {
  const [draft, setDraft] = useState(artifact.content)
  useEffect(() => setDraft(artifact.content), [artifact.id, artifact.content])
  return <div className="artifact-stage"><div className="artifact-stage-header"><div><span className="eyebrow success">DRAFT READY</span><h1>{artifact.title}</h1><p>{AGENTS[artifact.agentId].description}</p></div><div className="artifact-actions"><button className="icon-button" onClick={() => copy(draft)} aria-label="Copy artifact"><Copy size={16} /></button><button className="icon-button" onClick={() => exportDraft({ ...artifact, content: draft })} aria-label="Export artifact"><Save size={16} /></button><button className="icon-button" onClick={() => dispatch({ type: 'TOGGLE_PIN', artifactId: artifact.id })} aria-label="Pin artifact"><Pin size={16} fill={artifact.pinned ? 'currentColor' : 'none'} /></button></div></div><div className="artifact-layout"><div className="editor-wrap"><div className="editor-top"><span><FileText size={14} /> editable draft</span><span>v{artifact.version}</span></div><textarea className="artifact-editor" value={draft} onChange={(event) => setDraft(event.target.value)} onBlur={() => dispatch({ type: 'EDIT_ARTIFACT', artifactId: artifact.id, content: draft })} aria-label="Edit generated artifact" /><div className="editor-footer"><span><ShieldCheck size={13} /> Source attached</span><button className="primary-button small" onClick={() => dispatch({ type: 'EDIT_ARTIFACT', artifactId: artifact.id, content: draft })}>Save edits <Check size={14} /></button></div></div><Evidence state={state} artifact={artifact} /></div><div className="after-artifact"><div><span className="eyebrow">NEXT</span><h3>The draft is the payoff. The context is the compounding part.</h3><p>Review the changes we would remember before this agent writes for you again.</p></div><button className="primary-button" onClick={() => dispatch({ type: 'OPEN_CONTEXT_REVIEW' })}>Review context changes <ArrowRight size={16} /></button></div><button className="danger-link" onClick={() => dispatch({ type: 'DELETE_ARTIFACT', artifactId: artifact.id })}><Trash2 size={13} /> Delete this draft</button></div>
}
function Evidence({ state, artifact }: { state: WorkspaceState; artifact: Artifact }) { return <aside className="evidence-panel"><div className="evidence-header"><div><span className="eyebrow">EVIDENCE DRAWER</span><h3>What this used</h3></div><PanelRight size={16} /></div><p className="evidence-intro">Trace the draft back to your source before you trust it.</p><div className="evidence-list">{artifact.evidence.map((item) => { const claim = state.claims.find((candidate) => candidate.id === item.claimId); return <div className="evidence-item" key={item.claimId}><div className={'evidence-status ' + item.label}>{item.label === 'grounded' ? <Check size={12} /> : item.label === 'inferred' ? <Sparkles size={12} /> : <CircleAlert size={12} />}</div><div><div className="evidence-label">{item.label}</div><p>{claim ? compact(claim.sourceSnippet, 92) : item.note}</p><span>{claim ? 'from your capture' : 'not in the source'}</span></div></div> })}</div><div className="evidence-legend"><span><span className="legend-dot grounded" /> grounded</span><span><span className="legend-dot ungrounded" /> ask before trusting</span></div></aside> }
function ReviewScreen({ state, dispatch, health }: { state: WorkspaceState; dispatch: React.Dispatch<import('./types').Action>; health: number }) {
  const claims = state.lastGeneratedClaimIds.map((id) => state.claims.find((claim) => claim.id === id)).filter((claim): claim is ContextClaim => Boolean(claim))
  const conflicts = state.conflicts.filter((item) => item.status === 'open' && state.lastGeneratedClaimIds.includes(item.claimBId))
  return <div className="review-stage"><div className="review-header"><div><span className="eyebrow attention">NEEDS YOUR EYE</span><h1>What should we remember?</h1><p>Nothing becomes a fact until you say so. Keep the useful parts, dismiss the rest.</p></div><div className="context-score"><span>{health}%</span><small>health</small></div></div><div className="review-grid"><div className="claims-card"><div className="card-heading"><span className="eyebrow">PROPOSED SIGNALS</span><span className="muted-line">{claims.length} new</span></div>{claims.map((claim) => <ClaimReview key={claim.id} claim={claim} dispatch={dispatch} />)}</div><div className="conflict-card"><div className="card-heading"><span className="eyebrow">CONFLICT QUEUE</span><CircleAlert size={16} /></div>{conflicts.length === 0 ? <div className="conflict-empty"><CheckCircle2 size={22} /><strong>No new conflicts</strong><p>Nothing bumped into an existing context signal.</p></div> : conflicts.map((item) => <ConflictReview key={item.id} conflict={item} state={state} dispatch={dispatch} />)}</div></div><div className="review-footer"><span><ShieldCheck size={15} /> You can always edit or dismiss later.</span><button className="primary-button" onClick={() => dispatch({ type: 'FINISH_REVIEW' })}>Save context and finish <ArrowRight size={16} /></button></div></div>
}
function ClaimReview({ claim, dispatch }: { claim: ContextClaim; dispatch: React.Dispatch<import('./types').Action> }) { return <div className={'claim-review ' + claim.status}><div className="claim-kind">{claim.kind.replace('-', ' ')}</div><p>{claim.text}</p><span className="claim-source"><GitBranch size={12} /> “{compact(claim.sourceSnippet, 85)}”</span><div className="claim-actions">{claim.status === 'needs-review' ? <><button className="accept-button" onClick={() => dispatch({ type: 'ACCEPT_CLAIM', claimId: claim.id })}><Check size={14} /> Keep</button><button className="dismiss-button" onClick={() => dispatch({ type: 'DISMISS_CLAIM', claimId: claim.id })}>Dismiss</button></> : <span className="accepted-label"><CheckCircle2 size={14} /> {claim.status === 'active' ? 'Remembered' : 'Dismissed'}</span>}</div></div> }
function ConflictReview({ conflict, state, dispatch }: { conflict: WorkspaceState['conflicts'][number]; state: WorkspaceState; dispatch: React.Dispatch<import('./types').Action> }) {
  const existing = state.claims.find((claim) => claim.id === conflict.claimAId)
  const incoming = state.claims.find((claim) => claim.id === conflict.claimBId)
  if (!existing || !incoming) return null
  return <div className="conflict-review"><div className="conflict-title"><CircleAlert size={15} /> These two signals point in different directions.</div><div className="compare-box"><div><span>EXISTING</span><p>{existing.text}</p></div><div className="compare-arrow"><GitBranch size={15} /></div><div><span>NEW</span><p>{incoming.text}</p></div></div><div className="conflict-actions"><button onClick={() => dispatch({ type: 'RESOLVE_CONFLICT', conflictId: conflict.id, resolution: 'resolved', note: 'Kept the newer signal.' })}>Keep new</button><button onClick={() => dispatch({ type: 'RESOLVE_CONFLICT', conflictId: conflict.id, resolution: 'kept-both', note: 'Both audiences remain in play.' })}>Keep both</button></div></div>
}
function Recap({ state, dispatch }: { state: WorkspaceState; dispatch: React.Dispatch<import('./types').Action> }) { return <div className="recap-stage"><div className="recap-mark"><CheckCircle2 size={30} /></div><span className="eyebrow success">CAPTURE COMPLETE</span><h1>That thought has somewhere to go now.</h1><p className="stage-lede">{state.recap?.line}</p><div className="recap-stats"><div><strong>{state.recap?.claimsAdded || 0}</strong><span>signals remembered</span></div><div><strong>{state.recap?.conflictsFound || 0}</strong><span>decisions surfaced</span></div><div><strong>1</strong><span>draft made</span></div></div><div className="stage-actions"><button className="primary-button" onClick={() => dispatch({ type: 'SET_VIEW', view: 'home' })}>Back to today <ArrowRight size={16} /></button><button className="secondary-button" onClick={() => dispatch({ type: 'RESET_DEMO' })}>Start another ramble</button></div><p className="caption"><LockKeyhole size={13} /> Your demo data remains in this browser only.</p></div> }
function ContextPage({ state, health }: { state: WorkspaceState; health: number }) {
  const claims = state.claims.filter((item) => item.status !== 'dismissed')
  return <div className="library-view"><div className="library-header"><div><span className="eyebrow accent">YOUR MEMORY</span><h1>The business context behind the work.</h1><p>Atomic signals, kept close to their source. Review before they become invisible assumptions.</p></div><div className="big-health"><strong>{health}%</strong><span>context health</span></div></div><div className="context-summary"><div><strong>{state.claims.filter((item) => item.status === 'active').length}</strong><span>active signals</span></div><div><strong>{state.claims.filter((item) => item.status === 'needs-review').length}</strong><span>need review</span></div><div><strong>{state.conflicts.filter((item) => item.status === 'open').length}</strong><span>open conflicts</span></div><div><strong>{state.captures.length}</strong><span>source captures</span></div></div><div className="library-grid"><div className="claims-library"><div className="section-heading"><div><span className="eyebrow">SIGNAL LEDGER</span><h2>What Founder OS remembers</h2></div><span className="muted-line">Every line has a source</span></div>{claims.map((claim) => <div className="ledger-row" key={claim.id}><div className={'ledger-kind ' + claim.kind}>{claim.kind.replace('-', ' ')}</div><div className="ledger-main"><strong>{claim.text}</strong><span><GitBranch size={12} /> {compact(claim.sourceSnippet, 100)}</span></div><div className={'status-pill ' + claim.status}>{claim.status === 'needs-review' ? 'Review' : claim.status}</div></div>)}</div><div className="library-side"><div className="side-card"><div className="card-heading"><span className="eyebrow">DECISION QUEUE</span><CircleAlert size={15} /></div>{state.conflicts.filter((item) => item.status === 'open').map((item) => { const a = state.claims.find((claim) => claim.id === item.claimAId); const b = state.claims.find((claim) => claim.id === item.claimBId); return <div className="mini-conflict" key={item.id}><span>OPEN</span><p>{compact(a?.text || '', 62)}</p><p className="muted-line">vs. {compact(b?.text || '', 62)}</p></div> })}{state.conflicts.filter((item) => item.status === 'open').length === 0 && <div className="conflict-empty"><CheckCircle2 size={22} /><p>Your context is internally consistent.</p></div>}</div><div className="side-card"><div className="card-heading"><span className="eyebrow">DATA NOTE</span><LockKeyhole size={15} /></div><p>Demo mode keeps captures, claims, and drafts in localStorage. Nothing is sent to an AI provider or saved on a server.</p><span className="muted-line">A real product would add account sync, retention controls, and export/delete tooling here.</span></div></div></div></div>
}
function ArtifactsPage({ state, dispatch, copy, exportDraft }: { state: WorkspaceState; dispatch: React.Dispatch<import('./types').Action>; copy: (text: string) => void; exportDraft: (artifact: Artifact) => void }) {
  const [selectedId, setSelectedId] = useState(state.artifacts[0]?.id || '')
  const selected = state.artifacts.find((item) => item.id === selectedId) || state.artifacts[0]
  const [draft, setDraft] = useState(selected?.content || '')
  useEffect(() => setDraft(selected?.content || ''), [selected?.id, selected?.content])
  return <div className="library-view"><div className="library-header"><div><span className="eyebrow accent">WORK CREATED</span><h1>Drafts with a destination.</h1><p>Each artifact keeps the capture and context that shaped it nearby.</p></div><span className="archive-count">{state.artifacts.length} drafts</span></div><div className="artifacts-library"><div className="artifact-library-list">{state.artifacts.map((item) => <button className={'library-artifact ' + (item.id === selected?.id ? 'selected' : '')} key={item.id} onClick={() => setSelectedId(item.id)}><div className="artifact-icon"><FileText size={16} /></div><div><strong>{item.title}</strong><span>{AGENTS[item.agentId].short}</span></div><ChevronRight size={15} /></button>)}<button className="new-artifact-hint" onClick={() => dispatch({ type: 'SET_VIEW', view: 'home' })}><Plus size={15} /> Make something new</button></div>{selected ? <div className="library-editor"><div className="editor-top"><span><FileText size={14} /> {AGENTS[selected.agentId].label}</span><span>Updated {relative(selected.updatedAt)}</span></div><textarea className="artifact-editor large" value={draft} onChange={(event) => setDraft(event.target.value)} aria-label="Edit selected artifact" /><div className="editor-footer"><span>v{selected.version} · source attached</span><div className="inline-actions"><button className="secondary-button small" onClick={() => copy(draft)}><Copy size={14} /> Copy</button><button className="secondary-button small" onClick={() => exportDraft({ ...selected, content: draft })}><Save size={14} /> Export</button><button className="primary-button small" onClick={() => { dispatch({ type: 'EDIT_ARTIFACT', artifactId: selected.id, content: draft }); dispatch({ type: 'SET_VIEW', view: 'home' }) }}>Save <Check size={14} /></button></div></div></div> : <div className="empty-library"><FileText size={24} /><p>Your next useful draft will show up here.</p></div>}</div></div>
}
export default App
