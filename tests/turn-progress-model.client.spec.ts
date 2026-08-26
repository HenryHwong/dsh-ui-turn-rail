/**
 * Turn-progress derivation: one tick per loaded turn keyed to its first
 * user-question node, placeholders for whole-log turns outside the window.
 */
import { describe, expect, it } from 'vitest'
import type { ChatSnapshot } from '@deepseek-ai/dsh-client-runtime/client'
import { deriveTurnProgress } from '../src/client/turn-progress-model.ts'

interface FixtureNode {
  kind: string
  data?: { content?: readonly { type: 'text'; text: string }[] }
}

/** One snapshot with the given turn→keys mapping plus a turnOrder. */
function chatOf(turns: Record<number, string[]>, nodes: Record<string, FixtureNode> = {}): ChatSnapshot {
  const turnOrder = Object.keys(turns).map(Number).sort((a, b) => a - b)
  const byKey = new Map<string, number>()
  for (const [turn, keys] of Object.entries(turns)) {
    for (const key of keys) byKey.set(key, Number(turn))
  }
  return {
    order: turnOrder.flatMap(turn => turns[turn]),
    nodes: {
      get: key => ({ key, anchorSeq: 1, ...(nodes[key] ?? { kind: 'x' }) } as never),
      values: () => [],
    },
    locations: {
      getTurn: turn => turns[turn] ?? [],
      getStep: () => [],
    },
    timeline: {
      turnOrder,
      turns: new Map(turnOrder.map(turn => [turn, { turn, status: 'closed', steps: [] } as never])),
    },
    legacy: {
      nodes: [],
      turnTimings: new Map(),
      turnEnds: new Map(),
      partial: null,
      runningCalls: [],
    },
  } as ChatSnapshot
}

const QUESTION = { kind: 'user', data: { content: [{ type: 'text', text: '请修复计费显示' }] } } as const

describe('deriveTurnProgress', () => {
  it('keys each tick to the turn first user question, skipping preceding nodes', () => {
    const progress = deriveTurnProgress(chatOf(
      { 3: ['ctx3', 'q3', 'a3'], 4: ['q4'] },
      { ctx3: { kind: 'context', data: { content: [{ type: 'text', text: 'injected' }] } }, q3: QUESTION, a3: { kind: 'assistant' }, q4: QUESTION },
    ), undefined)
    expect(progress.ticks).toEqual([
      { turn: 3, key: 'q3', summary: '请修复计费显示' },
      { turn: 4, key: 'q4', summary: '请修复计费显示' },
    ])
  })

  it('summarizes a picked AI option (steering) as the question', () => {
    const progress = deriveTurnProgress(chatOf(
      { 2: ['opt2', 'a2'] },
      { opt2: { kind: 'steering', data: { content: [{ type: 'text', text: '修复计费显示' }] } }, a2: { kind: 'assistant' } },
    ), undefined)
    expect(progress.ticks).toEqual([{ turn: 2, key: 'opt2', summary: '修复计费显示' }])
  })

  it('falls back to the first node when a turn has no user text', () => {
    const progress = deriveTurnProgress(chatOf(
      { 3: ['a3'] },
      { a3: { kind: 'assistant', data: { content: [{ type: 'text', text: 'done' }] } } },
    ), undefined)
    expect(progress.ticks).toEqual([{ turn: 3, key: 'a3' }])
  })

  it('collapses and caps the question preview', () => {
    const long = '  ' + '很长的提问内容'.repeat(30)
    const progress = deriveTurnProgress(chatOf(
      { 1: ['q1'] },
      { q1: { kind: 'user', data: { content: [{ type: 'text', text: long }] } } },
    ), undefined)
    expect(progress.ticks[0]?.summary).toBeDefined()
    expect(progress.ticks[0]!.summary!.endsWith('…')).toBe(true)
    expect(progress.ticks[0]!.summary!.startsWith('很')).toBe(true)
  })

  it('splits the preview at the first sentence', () => {
    const progress = deriveTurnProgress(chatOf(
      { 1: ['q1'] },
      { q1: { kind: 'user', data: { content: [{ type: 'text', text: '修复计费显示。还有另一个问题？' }] } } },
    ), undefined)
    expect(progress.ticks[0]?.summary).toBe('修复计费显示。')
  })

  it('splits the preview at an ASCII sentence terminator', () => {
    const progress = deriveTurnProgress(chatOf(
      { 1: ['q1'] },
      { q1: { kind: 'user', data: { content: [{ type: 'text', text: 'Fix billing. Also check X?' }] } } },
    ), undefined)
    expect(progress.ticks[0]?.summary).toBe('Fix billing.')
  })

  it('caps an overlong first sentence with an ellipsis', () => {
    const long = '问'.repeat(70) + '。后面还有问题'
    const progress = deriveTurnProgress(chatOf(
      { 1: ['q1'] },
      { q1: { kind: 'user', data: { content: [{ type: 'text', text: long }] } } },
    ), undefined)
    expect(progress.ticks[0]?.summary).toBe('问'.repeat(60) + '…')
  })

  it('keeps the whole text when the question starts with a terminator', () => {
    const progress = deriveTurnProgress(chatOf(
      { 1: ['q1'] },
      { q1: { kind: 'user', data: { content: [{ type: 'text', text: '！开头的问题' }] } } },
    ), undefined)
    expect(progress.ticks[0]?.summary).toBe('！开头的问题')
  })

  it('lists whole-log turns outside the window as placeholders in ascending order', () => {
    const progress = deriveTurnProgress(chatOf({ 6: ['n6a'], 7: ['n7a'] }), 10)
    expect(progress.placeholders).toEqual([1, 2, 3, 4, 5, 8, 9, 10])
  })

  it('produces no placeholders without the whole-log turn count', () => {
    const progress = deriveTurnProgress(chatOf({ 2: ['n2a'] }), undefined)
    expect(progress.placeholders).toEqual([])
  })

  it('omits turns whose window has no rendered node', () => {
    const progress = deriveTurnProgress(chatOf({ 1: [] }), 3)
    expect(progress.ticks).toEqual([])
    expect(progress.placeholders).toEqual([1, 2, 3])
  })
})
