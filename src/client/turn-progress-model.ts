/**
 * Turn-progress derivation for the conversation rail: one tick per loaded
 * turn keyed to its first user-question node (the jump target), plus
 * placeholder turn numbers for whole-log turns the loaded window has not
 * paged in yet.
 *
 * @module @deepseek-ai/dsh-client-ui-turn-rail/turn-progress-model
 */

import type { ChatSnapshot } from '@deepseek-ai/dsh-client-runtime/client'

/** Single-line question preview cap. */
const SUMMARY_MAX_CHARS = 60

/** One loaded turn's rail tick; `key` is the jump target (the turn's first user-question node). */
export interface TurnProgressTick {
  turn: number
  key: string
  /** Single-line preview of the turn's first user question; absent when the window holds no user text. */
  summary?: string
}

/** The rail's derived facts over one chat snapshot. */
export interface TurnProgress {
  /** Loaded turns in window order (oldest first), one tick each. */
  ticks: TurnProgressTick[]
  /** Whole-log turns the window has not loaded, ascending; empty without the sessionStats projection. */
  placeholders: number[]
}

/** First question of a turn — a typed user message or a picked AI option
 * (steering): its node key plus the collapsed preview line. */
function questionOf(chat: ChatSnapshot, keys: readonly string[]): { key: string; text: string } | undefined {
  for (const key of keys) {
    const node = chat.nodes.get(key)
    if (node?.kind !== 'user' && node?.kind !== 'steering') continue
    const content = (node.data as { content?: readonly { type: string; text?: unknown }[] } | undefined)?.content
    if (content === undefined) continue
    const text = content
      .filter(block => block.type === 'text' && typeof block.text === 'string')
      .map(block => block.text as string)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim()
    if (text.length === 0) continue
    return { key, text }
  }
  return undefined
}

/** Complete first sentence of a question, split at the first sentence terminator. */
function firstSentence(text: string): string {
  const end = text.search(/[。！？!?.]/)
  if (end <= 0) return text
  return text.slice(0, end + 1)
}

/**
 * Derive the rail facts from the current chat window. Ticks target the
 * turn's first question (typed or picked from AI options) so a jump lands
 * on the question, never on a preceding context or reasoning row.
 * @param chat - the current conversation snapshot.
 * @param totalTurns - whole-log turn count from the `sessionStats` projection; undefined without it.
 * @returns the tick list and placeholder turns.
 */
export function deriveTurnProgress(chat: ChatSnapshot, totalTurns: number | undefined): TurnProgress {
  const ticks: TurnProgressTick[] = []
  for (const turn of chat.timeline.turnOrder) {
    const keys = chat.locations.getTurn(turn)
    const first = keys[0]
    if (first === undefined) continue
    const question = questionOf(chat, keys)
    if (question === undefined) {
      ticks.push({ turn, key: first })
      continue
    }
    const preview = firstSentence(question.text)
    const summary = preview.length > SUMMARY_MAX_CHARS
      ? `${preview.slice(0, SUMMARY_MAX_CHARS)}…`
      : preview
    ticks.push({ turn, key: question.key, summary })
  }
  const loaded = new Set(ticks.map(tick => tick.turn))
  const placeholders: number[] = []
  if (totalTurns !== undefined) {
    for (let turn = 1; turn <= totalTurns; turn++) {
      if (!loaded.has(turn)) placeholders.push(turn)
    }
  }
  return { ticks, placeholders }
}
