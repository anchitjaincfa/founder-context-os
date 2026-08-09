import { createSeedState } from './data'
import type { Action, AgentId, Artifact, ContextClaim, ContextConflict, WorkspaceState } from './types'

export const AGENTS: Record<AgentId, { label: string; short: string; description: string }> = {
  prd: { label: 'PRD writer', short: 'Turn a thought into a build brief', description: 'Product problem, scope, acceptance criteria, and the next decision.' },
  landing: { label: 'Offer architect', short: 'Make the offer easy to understand', description: 'A crisp promise, audience, proof, and call to action.' },
  investor: { label: 'Investor update', short: 'Keep momentum visible', description: 'Progress, evidence, risks, and the next proof point.' },
  teardown: { label: 'Competitor teardown', short: 'Find the open space', description: 'Positioning, alternatives, gaps, and a wedge worth testing.' },
  note: { label: 'Founder note', short: 'Keep the signal, lose the clutter', description: 'A clean decision memo that preserves your voice.' },
}

const nowIso = () => new Date().toISOString()
const id = (prefix: string) => prefix + '-' + Math.random().toString(36).slice(2, 9)

export function routeTranscript(text: string): AgentId {
  const lower = text.toLowerCase()
  if (/(prd|feature|build|ship|spec|acceptance|roadmap)/.test(lower)) return 'prd'
  if (/(landing|offer|copy|headline|sell|position|customer)/.test(lower)) return 'landing'
  if (/(investor|fundraise|traction|revenue|raise|runway|update)/.test(lower)) return 'investor'
  if (/(competitor|alternative|market|compare|versus|different)/.test(lower)) return 'teardown'
  return 'note'
}

function kindFor(text: string): ContextClaim['kind'] {
  const lower = text.toLowerCase()
  if (/(customer|user|founder|team|audience|people)/.test(lower)) return 'audience'
  if (/(want|need|goal|next|milestone|ship|launch|test)/.test(lower)) return 'goal'
  if (/(feel|believe|think|should|tone|voice|warm|direct)/.test(lower)) return lower.includes('tone') || lower.includes('voice') ? 'voice' : 'belief'
  if (/(question|wonder|unsure|maybe|decide)/.test(lower)) return 'open-loop'
  return 'fact'
}

function sentences(text: string) {
  return text.replace(/\s+/g, ' ').split(/[.!?]\s+/).map((part) => part.trim()).filter((part) => part.length > 16).slice(0, 4)
}

export function extractClaims(text: string, captureId: string): ContextClaim[] {
  const parts = sentences(text)
  const source = parts.length > 0 ? parts : [text.trim()]
  return source.slice(0, 4).map((part, index) => ({
    id: id('claim'),
    kind: kindFor(part),
    text: part.endsWith('.') ? part : part + '.',
    sourceCaptureId: captureId,
    sourceSnippet: part,
    createdAt: nowIso(),
    confidence: Math.max(0.72, 0.94 - index * 0.05),
    status: 'needs-review',
  }))
}

function normalizedClaim(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim()
}

export function detectConflicts(claims: ContextClaim[], existing: ContextClaim[]): ContextConflict[] {
  const conflicts: ContextConflict[] = []
  for (const incoming of claims) {
    const incomingText = normalizedClaim(incoming.text)
    for (const prior of existing.filter((claim) => claim.status === 'active' || claim.status === 'needs-review')) {
      const incomingAudience = /(solo|individual|freelance)/.test(incomingText)
      const priorAudience = /(team|teams|startup|company)/.test(normalizedClaim(prior.text))
      const sameKind = incoming.kind === prior.kind || incoming.kind === 'audience' || prior.kind === 'audience'
      const overlap = incomingText.split(' ').filter((word) => word.length > 4 && normalizedClaim(prior.text).includes(word)).length
      if (sameKind && ((incomingAudience && priorAudience) || overlap >= 2)) conflicts.push({ id: id('conflict'), claimAId: prior.id, claimBId: incoming.id, status: 'open' })
    }
  }
  return conflicts
}

function firstLine(text: string) {
  return text.split(/[.!?]/)[0].trim()
}

function artifactContent(agentId: AgentId, transcript: string, claims: ContextClaim[]) {
  const signal = firstLine(transcript) || 'A new founder signal'
  const claimLines = claims.map((claim) => '- ' + claim.text).join('\n')
  if (agentId === 'prd') return 'Problem\n' + signal + '\n\nUser and context\n' + claimLines + '\n\nScope\n1. Make the core workflow obvious in one session.\n2. Preserve the founder\'s words as the source of truth.\n3. Surface one decision or next action instead of a wall of ideas.\n\nAcceptance criteria\n- A founder can explain the job in one sentence.\n- The first session returns a usable brief, not a summary.\n- Every context change links back to a capture.\n- Conflicts are visible before they influence the next artifact.\n\nOpen questions\n- What must be true for the next user to call this a habit?\n- Which signal would disprove the current audience bet?'
  if (agentId === 'landing') return 'Promise\n' + signal + '\n\nFor\n' + claimLines + '\n\nPositioning\nSay the useful outcome first. Let the product feel like a calm operator who remembers what matters.\n\nOffer\nBring one messy thought. Leave with one clear next step and a finished draft.\n\nProof to collect\n- One before/after artifact.\n- One customer quote.\n- One repeated weekly use case.'
  if (agentId === 'investor') return 'Progress\n' + signal + '\n\nWhat changed\n' + claimLines + '\n\nWhy it matters\nThe next proof point is specific enough to measure and small enough to ship.\n\nRisks\n- The audience may still be too broad.\n- A polished artifact is not the same as a habit.\n\nNext proof point\nRun the smallest test that makes the next update more true.'
  if (agentId === 'teardown') return 'Question\n' + signal + '\n\nWhat the market already does\nCapture, summarize, and store notes.\n\nWhere the opening may be\nA context ledger that shows what changed, why it changed, and which finished work uses it.\n\nSignals to compare\n- Time from thought to usable output.\n- Whether the product remembers decisions, not just words.\n- Whether founders trust the source trail.\n\nNext move\nInterview three users who already keep a voice memo habit.'
  return 'Founder note\n' + signal + '\n\nThe signal\n' + claimLines + '\n\nDecision\nKeep the next step small, visible, and attached to a real proof point.\n\nOpen loop\nWhat would make this feel more like a trusted operating rhythm than another place to store thoughts?'
}

export function generateArtifact(agentId: AgentId, transcript: string, claims: ContextClaim[], captureId: string): Artifact {
  const artifactId = id('artifact')
  const evidence: Artifact['evidence'] = claims.slice(0, 3).map((claim, index) => ({ claimId: claim.id, label: index === 2 ? 'inferred' as const : 'grounded' as const, note: index === 2 ? 'This is an interpretation built from the capture.' : 'Directly traceable to the founder capture.' }))
  evidence.push({ claimId: 'ungrounded-' + artifactId, label: 'ungrounded', note: 'A useful suggestion, not a stated founder fact. Treat it as a question.' })
  return {
    id: artifactId,
    agentId,
    title: AGENTS[agentId].label + ' — ' + new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    content: artifactContent(agentId, transcript, claims),
    createdAt: nowIso(),
    updatedAt: nowIso(),
    captureId,
    evidence,
    pinned: false,
    version: 1,
  }
}

export function getContextHealth(state: WorkspaceState) {
  const active = state.claims.filter((claim) => claim.status === 'active').length
  const review = state.claims.filter((claim) => claim.status === 'needs-review').length
  const openConflicts = state.conflicts.filter((conflict) => conflict.status === 'open').length
  return Math.max(18, Math.min(98, 48 + active * 7 - review * 2 - openConflicts * 5))
}

export function reducer(state: WorkspaceState, action: Action): WorkspaceState {
  switch (action.type) {
    case 'SET_VIEW': return { ...state, view: action.view }
    case 'START_CAPTURE': return { ...state, view: 'home', flowState: 'recording', transcript: '', activeCaptureId: null, activeAgentId: null, recap: null }
    case 'SET_TRANSCRIPT': return { ...state, transcript: action.text, flowState: 'recording' }
    case 'STOP_CAPTURE': return { ...state, flowState: state.transcript.trim().length > 0 ? 'transcribing' : 'recording_silent' }
    case 'SET_TRANSCRIPTION': {
      const capture = { id: id('capture'), mode: 'voice' as const, text: action.text.trim(), createdAt: nowIso(), durationSeconds: action.durationSeconds }
      return { ...state, flowState: 'transcript_ready', transcript: action.text.trim(), captures: [capture, ...state.captures], activeCaptureId: capture.id }
    }
    case 'SET_ROUTE': return { ...state, flowState: 'routed', activeAgentId: action.agentId }
    case 'GENERATE': {
      if (!state.activeCaptureId || !state.activeAgentId) return state
      const capture = state.captures.find((item) => item.id === state.activeCaptureId)
      if (!capture) return state
      const newClaims = extractClaims(state.transcript, capture.id)
      const artifact = generateArtifact(state.activeAgentId, state.transcript, newClaims, capture.id)
      return { ...state, flowState: 'draft_ready', claims: [...newClaims, ...state.claims], conflicts: [...detectConflicts(newClaims, state.claims), ...state.conflicts], artifacts: [artifact, ...state.artifacts], lastGeneratedArtifactId: artifact.id, lastGeneratedClaimIds: newClaims.map((claim) => claim.id) }
    }
    case 'OPEN_CONTEXT_REVIEW': return { ...state, flowState: 'context_review' }
    case 'ACCEPT_CLAIM': return { ...state, claims: state.claims.map((claim) => claim.id === action.claimId ? { ...claim, status: 'active' } : claim) }
    case 'DISMISS_CLAIM': return { ...state, claims: state.claims.map((claim) => claim.id === action.claimId ? { ...claim, status: 'dismissed' } : claim) }
    case 'RESOLVE_CONFLICT': return { ...state, conflicts: state.conflicts.map((conflict) => conflict.id === action.conflictId ? { ...conflict, status: action.resolution, resolutionNote: action.note } : conflict) }
    case 'FINISH_REVIEW': {
      const artifact = state.artifacts.find((item) => item.id === state.lastGeneratedArtifactId)
      const added = state.lastGeneratedClaimIds.filter((claimId) => state.claims.find((claim) => claim.id === claimId)?.status === 'active').length
      const conflictsFound = state.conflicts.filter((conflict) => state.lastGeneratedClaimIds.includes(conflict.claimBId)).length
      return { ...state, flowState: 'recapped', recap: { id: id('recap'), createdAt: nowIso(), artifactTitle: artifact?.title || 'New artifact', claimsAdded: added, conflictsFound, line: conflictsFound > 0 ? 'One decision is still visible in your context queue.' : 'Your context is a little more useful than it was five minutes ago.' } }
    }
    case 'EDIT_ARTIFACT': return { ...state, artifacts: state.artifacts.map((artifact) => artifact.id === action.artifactId ? { ...artifact, content: action.content, updatedAt: nowIso(), version: artifact.version + 1 } : artifact) }
    case 'TOGGLE_PIN': return { ...state, artifacts: state.artifacts.map((artifact) => artifact.id === action.artifactId ? { ...artifact, pinned: !artifact.pinned } : artifact) }
    case 'DELETE_ARTIFACT': return { ...state, artifacts: state.artifacts.filter((artifact) => artifact.id !== action.artifactId), lastGeneratedArtifactId: state.lastGeneratedArtifactId === action.artifactId ? null : state.lastGeneratedArtifactId }
    case 'RESET_DEMO': return createSeedState()
    default: return state
  }
}
