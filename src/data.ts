import type { Artifact, ContextClaim, WorkspaceState } from './types'

const seedCaptureId = 'capture-seed-001'
const seedCaptureTwoId = 'capture-seed-002'
const seedClaimOne = 'claim-seed-001'
const seedClaimTwo = 'claim-seed-002'
const seedClaimThree = 'claim-seed-003'
const seedClaimFour = 'claim-seed-004'

const seedClaims: ContextClaim[] = [
  {
    id: seedClaimOne,
    kind: 'fact',
    text: 'FocusFox is a calm planning companion for solo founders.',
    sourceCaptureId: seedCaptureId,
    sourceSnippet: 'I am building FocusFox for solo founders who need a calmer way to plan.',
    createdAt: '2026-08-08T08:15:00.000Z',
    confidence: 0.96,
    status: 'active',
  },
  {
    id: seedClaimTwo,
    kind: 'audience',
    text: 'The first audience is small product teams who are moving quickly.',
    sourceCaptureId: seedCaptureTwoId,
    sourceSnippet: 'We may actually start with small product teams because they have a sharper pain.',
    createdAt: '2026-08-08T09:10:00.000Z',
    confidence: 0.85,
    status: 'needs-review',
  },
  {
    id: seedClaimThree,
    kind: 'voice',
    text: 'Writing should feel warm, direct, and quietly optimistic.',
    sourceCaptureId: seedCaptureId,
    sourceSnippet: 'Keep the tone warm and direct. No hype.',
    createdAt: '2026-08-08T08:15:00.000Z',
    confidence: 0.91,
    status: 'active',
  },
  {
    id: seedClaimFour,
    kind: 'goal',
    text: 'The next milestone is a private beta with ten founders.',
    sourceCaptureId: seedCaptureTwoId,
    sourceSnippet: 'The next milestone is getting ten founders into a private beta.',
    createdAt: '2026-08-08T09:10:00.000Z',
    confidence: 0.94,
    status: 'active',
  },
]

const seedArtifacts: Artifact[] = [
  {
    id: 'artifact-seed-001',
    agentId: 'investor',
    title: 'Investor update — August 8',
    content: 'Progress\nFocusFox is moving toward a private beta with ten founders.\n\nWhat changed\nThe audience is being narrowed from a broad founder tool to a calmer planning companion.\n\nNext proof point\nRecruit the first ten beta users and measure whether weekly planning becomes a habit.\n\nOpen question\nDo solo founders or small product teams feel the sharper pain?',
    createdAt: '2026-08-08T09:30:00.000Z',
    updatedAt: '2026-08-08T09:30:00.000Z',
    captureId: seedCaptureTwoId,
    evidence: [
      { claimId: seedClaimFour, label: 'grounded', note: 'Directly supported by the beta milestone capture.' },
      { claimId: seedClaimTwo, label: 'grounded', note: 'Directly supported by the audience decision capture.' },
      { claimId: 'ungrounded-seed-001', label: 'ungrounded', note: 'A suggested metric, not a stated founder fact.' },
    ],
    pinned: true,
    version: 1,
  },
]

export function createSeedState(): WorkspaceState {
  const captures = [
    {
      id: seedCaptureId,
      mode: 'voice' as const,
      text: 'I am building FocusFox for solo founders who need a calmer way to plan. Keep the tone warm and direct. No hype.',
      createdAt: '2026-08-08T08:15:00.000Z',
      durationSeconds: 38,
    },
    {
      id: seedCaptureTwoId,
      mode: 'text' as const,
      text: 'We may actually start with small product teams because they have a sharper pain. The next milestone is getting ten founders into a private beta.',
      createdAt: '2026-08-08T09:10:00.000Z',
      durationSeconds: 24,
    },
  ]

  return {
    mode: 'demo',
    view: 'home',
    flowState: 'empty',
    transcript: '',
    captures,
    claims: seedClaims,
    conflicts: [{ id: 'conflict-seed-001', claimAId: seedClaimOne, claimBId: seedClaimTwo, status: 'open' }],
    artifacts: seedArtifacts,
    activeCaptureId: null,
    activeAgentId: null,
    lastGeneratedArtifactId: null,
    lastGeneratedClaimIds: [],
    recap: null,
  }
}
