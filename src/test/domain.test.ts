import { describe, expect, it } from 'vitest'
import { createSeedState } from '../data'
import { detectConflicts, extractClaims, generateArtifact, getContextHealth, reducer, routeTranscript } from '../domain'

describe('Founder OS domain', () => {
  it('routes product language to the PRD agent', () => {
    expect(routeTranscript('We need to ship the first build brief and define acceptance criteria.')).toBe('prd')
  })
  it('routes fundraising language to the investor agent', () => {
    expect(routeTranscript('Our runway is short and I need to write an investor update.')).toBe('investor')
  })
  it('extracts source-linked atomic claims from a capture', () => {
    const claims = extractClaims('We are building for solo founders. The next goal is a private beta.', 'capture-test')
    expect(claims).toHaveLength(2)
    expect(claims[0].sourceCaptureId).toBe('capture-test')
    expect(claims[1].kind).toBe('goal')
  })
  it('flags an audience conflict instead of silently overwriting', () => {
    const conflicts = detectConflicts(extractClaims('We are now focusing on small teams.', 'capture-test'), createSeedState().claims)
    expect(conflicts.length).toBeGreaterThan(0)
    expect(conflicts[0].status).toBe('open')
  })
  it('keeps generated evidence linked to claims and labels suggestions', () => {
    const claims = extractClaims('Build a focused weekly planning flow for founders.', 'capture-test')
    const artifact = generateArtifact('prd', 'Build a focused weekly planning flow for founders.', claims, 'capture-test')
    expect(artifact.evidence.some((item) => item.label === 'grounded')).toBe(true)
    expect(artifact.evidence.some((item) => item.label === 'ungrounded')).toBe(true)
  })
  it('reaches draft ready through the reducer', () => {
    let state = createSeedState()
    state = reducer(state, { type: 'START_CAPTURE', mode: 'text' })
    state = reducer(state, { type: 'SET_TRANSCRIPT', text: 'We should ship a PRD for a calmer planning workflow.' })
    state = reducer(state, { type: 'STOP_CAPTURE' })
    state = reducer(state, { type: 'SET_TRANSCRIPTION', text: state.transcript, durationSeconds: 20 })
    state = reducer(state, { type: 'SET_ROUTE', agentId: 'prd' })
    state = reducer(state, { type: 'GENERATE' })
    expect(state.flowState).toBe('draft_ready')
    expect(state.lastGeneratedArtifactId).toBeTruthy()
    expect(state.lastGeneratedClaimIds.length).toBeGreaterThan(0)
  })
  it('accepts a claim without mutating the source capture', () => {
    let state = createSeedState()
    state = reducer(state, { type: 'START_CAPTURE', mode: 'text' })
    state = reducer(state, { type: 'SET_TRANSCRIPT', text: 'We need a calmer weekly planning workflow.' })
    state = reducer(state, { type: 'STOP_CAPTURE' })
    state = reducer(state, { type: 'SET_TRANSCRIPTION', text: state.transcript, durationSeconds: 18 })
    state = reducer(state, { type: 'SET_ROUTE', agentId: 'prd' })
    state = reducer(state, { type: 'GENERATE' })
    const claimId = state.lastGeneratedClaimIds[0]
    const captureId = state.activeCaptureId
    state = reducer(state, { type: 'ACCEPT_CLAIM', claimId })
    expect(state.claims.find((claim) => claim.id === claimId)?.status).toBe('active')
    expect(state.captures.find((capture) => capture.id === captureId)?.text).toContain('calmer')
  })
  it('keeps health bounded and reset scoped to the demo seed', () => {
    const state = createSeedState()
    expect(getContextHealth(state)).toBeGreaterThan(0)
    expect(getContextHealth(state)).toBeLessThanOrEqual(98)
    const reset = reducer(state, { type: 'RESET_DEMO' })
    expect(reset.artifacts).toHaveLength(1)
    expect(reset.mode).toBe('demo')
  })
})
