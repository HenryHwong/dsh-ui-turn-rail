/**
 * Turn-progress derivation: a tick per turn whose question node is in the
 * window (keyed to that node), unloaded entries for turns whose question is
 * not in the window yet, all in ascending turn order.
 */
import { describe, expect, it } from 'vitest'
import type { ChatSnapshot } from '@deepseek-ai/dsh-client-runtime/client'
import { deriveTurnProgress, type TurnProgress } from '../src/client/turn-progress-model.ts'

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

/** The loaded tick's summary for one turn, undefined when absent. */
function summaryOf(progress: TurnProgress, turn: number): string | undefined {
  const entry = progress.entries.find(candidate => candidate.turn === turn && candidate.kind === 'tick')
  return entry?.kind === 'tick' ? entry.summary : undefined
}

describe('deriveTurnProgress', () => {
  it('keys each tick to the turn first user question, skipping preceding nodes', () => {
    const progress = deriveTurnProgress(chatOf(
      { 3: ['ctx3', 'q3', 'a3'], 4: ['q4'] },
      { ctx3: { kind: 'context', data: { content: [{ type: 'text', text: 'injected' }] } }, q3: QUESTION, a3: { kind: 'assistant' }, q4: QUESTION },
    ), undefined)
    expect(progress.entries).toEqual([
      { kind: 'tick', turn: 3, key: 'q3', summary: '请修复计费显示' },
      { kind: 'tick', turn: 4, key: 'q4', summary: '请修复计费显示' },
    ])
  })

  it('summarizes a picked AI option (steering) as the question', () => {
    const progress = deriveTurnProgress(chatOf(
      { 2: ['opt2', 'a2'] },
      { opt2: { kind: 'steering', data: { content: [{ type: 'text', text: '修复计费显示' }] } }, a2: { kind: 'assistant' } },
    ), undefined)
    expect(progress.entries).toEqual([{ kind: 'tick', turn: 2, key: 'opt2', summary: '修复计费显示' }])
  })

  it('marks a turn without a question node as unloaded', () => {
    const progress = deriveTurnProgress(chatOf(
      { 3: ['a3'] },
      { a3: { kind: 'assistant', data: { content: [{ type: 'text', text: 'done' }] } } },
    ), undefined)
    expect(progress.entries).toEqual([{ kind: 'unloaded', turn: 3 }])
  })

  it('keeps a boundary turn unloaded while only its reply is in the window', () => {
    const progress = deriveTurnProgress(chatOf(
      { 2: ['a2'] },
      { a2: { kind: 'assistant', data: { content: [{ type: 'text', text: 'reply' }] } } },
    ), 2)
    expect(progress.entries).toEqual([
      { kind: 'unloaded', turn: 1 },
      { kind: 'unloaded', turn: 2 },
    ])
  })

  it('marks a question node without text as a loaded tick without summary', () => {
    const progress = deriveTurnProgress(chatOf(
      { 1: ['q1'] },
      { q1: { kind: 'user', data: { content: [] } } },
    ), undefined)
    expect(progress.entries).toEqual([{ kind: 'tick', turn: 1, key: 'q1' }])
  })

  it('collapses and caps the question preview', () => {
    const long = '  ' + '很长的提问内容'.repeat(30)
    const progress = deriveTurnProgress(chatOf(
      { 1: ['q1'] },
      { q1: { kind: 'user', data: { content: [{ type: 'text', text: long }] } } },
    ), undefined)
    const summary = summaryOf(progress, 1)
    expect(summary).toBeDefined()
    expect(summary!.endsWith('…')).toBe(true)
    expect(summary!.startsWith('很')).toBe(true)
  })

  it('keeps a multi-sentence question in full within the cap', () => {
    const progress = deriveTurnProgress(chatOf(
      { 1: ['q1'] },
      { q1: { kind: 'user', data: { content: [{ type: 'text', text: '修复计费显示。还有另一个问题？' }] } } },
    ), undefined)
    expect(summaryOf(progress, 1)).toBe('修复计费显示。还有另一个问题？')
  })

  it('keeps ASCII-punctuated questions in full within the cap', () => {
    const progress = deriveTurnProgress(chatOf(
      { 1: ['q1'] },
      { q1: { kind: 'user', data: { content: [{ type: 'text', text: 'Fix billing. Also check X?' }] } } },
    ), undefined)
    expect(summaryOf(progress, 1)).toBe('Fix billing. Also check X?')
  })

  it('caps an overlong question with an ellipsis', () => {
    const long = '问'.repeat(70) + '。后面还有问题'
    const progress = deriveTurnProgress(chatOf(
      { 1: ['q1'] },
      { q1: { kind: 'user', data: { content: [{ type: 'text', text: long }] } } },
    ), undefined)
    expect(summaryOf(progress, 1)).toBe('问'.repeat(60) + '…')
  })

  it('caps by characters, not by sentence boundaries', () => {
    const progress = deriveTurnProgress(chatOf(
      { 1: ['q1'] },
      { q1: { kind: 'user', data: { content: [{ type: 'text', text: '问'.repeat(30) + '。' + '答'.repeat(30) }] } } },
    ), undefined)
    expect(summaryOf(progress, 1)).toBe('问'.repeat(30) + '。' + '答'.repeat(29) + '…')
  })

  it('keeps a short question in full', () => {
    const progress = deriveTurnProgress(chatOf(
      { 1: ['q1'] },
      { q1: { kind: 'user', data: { content: [{ type: 'text', text: '！开头的问题' }] } } },
    ), undefined)
    expect(summaryOf(progress, 1)).toBe('！开头的问题')
  })

  it('interleaves loaded ticks and unloaded turns in ascending order', () => {
    const progress = deriveTurnProgress(chatOf(
      { 2: ['q2'], 3: ['a3'], 4: ['q4'] },
      { q2: QUESTION, a3: { kind: 'assistant' }, q4: QUESTION },
    ), 5)
    expect(progress.entries).toEqual([
      { kind: 'unloaded', turn: 1 },
      { kind: 'tick', turn: 2, key: 'q2', summary: '请修复计费显示' },
      { kind: 'unloaded', turn: 3 },
      { kind: 'tick', turn: 4, key: 'q4', summary: '请修复计费显示' },
      { kind: 'unloaded', turn: 5 },
    ])
  })

  it('produces no whole-log entries without the turn count', () => {
    const progress = deriveTurnProgress(chatOf({ 2: ['n2a'] }), undefined)
    expect(progress.entries).toEqual([{ kind: 'unloaded', turn: 2 }])
  })

  it('omits turns whose window has no rendered node', () => {
    const progress = deriveTurnProgress(chatOf({ 1: [] }), 3)
    expect(progress.entries).toEqual([
      { kind: 'unloaded', turn: 1 },
      { kind: 'unloaded', turn: 2 },
      { kind: 'unloaded', turn: 3 },
    ])
  })
})
