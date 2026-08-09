export type AgentId = 'prd' | 'landing' | 'investor' | 'teardown' | 'note'
export type ClaimKind = 'fact' | 'belief' | 'goal' | 'audience' | 'voice' | 'open-loop'
export type ClaimStatus = 'active' | 'needs-review' | 'superseded' | 'dismissed'
export type ConflictStatus = 'open' | 'resolved' | 'kept-both'
export type FlowState =
  | 'empty'
  | 'recording'
  | 'recording_silent'
  | 'transcribing'
  | 'transcript_ready'
  | 'routed'
  | 'generating'
  | 'draft_ready'
  | 'context_review'
  | 'recapped'
export type View = 'home' | 'context' | 'artifacts'

export interface Capture {
  id: string
  mode: 'voice' | 'text'
  text: string
  createdAt: string
  durationSeconds: number
}

export interface ContextClaim {
  id: string
  kind: ClaimKind
  text: string
  sourceCaptureId: string
  sourceSnippet: string
  createdAt: string
  confidence: number
  status: ClaimStatus
}

export interface ContextConflict {
  id: string
  claimAId: string
  claimBId: string
  status: ConflictStatus
  resolutionNote?: string
}

export interface Evidence {
  claimId: string
  label: 'grounded' | 'inferred' | 'ungrounded'
  note: string
}

export interface Artifact {
  id: string
  agentId: AgentId
  title: string
  content: string
  createdAt: string
  updatedAt: string
  captureId: string
  evidence: Evidence[]
  pinned: boolean
  version: number
}

export interface Recap {
  id: string
  createdAt: string
  artifactTitle: string
  claimsAdded: number
  conflictsFound: number
  line: string
}

export interface WorkspaceState {
  mode: 'demo'
  view: View
  flowState: FlowState
  transcript: string
  captures: Capture[]
  claims: ContextClaim[]
  conflicts: ContextConflict[]
  artifacts: Artifact[]
  activeCaptureId: string | null
  activeAgentId: AgentId | null
  lastGeneratedArtifactId: string | null
  lastGeneratedClaimIds: string[]
  recap: Recap | null
}

export type Action =
  | { type: 'SET_VIEW'; view: View }
  | { type: 'START_CAPTURE'; mode: 'voice' | 'text' }
  | { type: 'SET_TRANSCRIPT'; text: string }
  | { type: 'STOP_CAPTURE' }
  | { type: 'SET_TRANSCRIPTION'; text: string; durationSeconds: number }
  | { type: 'SET_ROUTE'; agentId: AgentId }
  | { type: 'GENERATE' }
  | { type: 'OPEN_CONTEXT_REVIEW' }
  | { type: 'ACCEPT_CLAIM'; claimId: string }
  | { type: 'DISMISS_CLAIM'; claimId: string }
  | { type: 'RESOLVE_CONFLICT'; conflictId: string; resolution: ConflictStatus; note: string }
  | { type: 'FINISH_REVIEW' }
  | { type: 'EDIT_ARTIFACT'; artifactId: string; content: string }
  | { type: 'TOGGLE_PIN'; artifactId: string }
  | { type: 'DELETE_ARTIFACT'; artifactId: string }
  | { type: 'RESET_DEMO' }
