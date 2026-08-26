/**
 * Turn-progress derivation for the conversation rail: one entry per turn in
 * ascending order. A turn whose question is in the loaded window gets a tick
 * keyed to that question node (the jump target); a turn whose question has
 * not been paged in yet gets an unloaded entry that deep-loads on click.
 *
 * @module @huanghanheng/dsh-ui-turn-rail/turn-progress-model
 */

import type { ChatSnapshot } from '@deepseek-ai/dsh-client-runtime/client'

/** Single-line question preview cap. */
const SUMMARY_MAX_CHARS = 60

/** One loaded turn's rail tick; `key` is its in-window question node. */
export interface TurnProgressTick {
  turn: number
  key: string
  /** Single-line preview of the question; absent when it carries no text. */
  summary?: string
}

/** One rail entry: a loaded tick or a turn whose question is not in the window. */
export type TurnRailEntry =
  | ({ kind: 'tick' } & TurnProgressTick)
  | { kind: 'unloaded'; turn: number }

/** The rail's derived facts over one chat snapshot. */
export interface TurnProgress {
  /** All turns in ascending order, loaded ticks and unloaded entries interleaved. */
  entries: TurnRailEntry[]
}

/** First question of a turn — a typed user message or a picked AI option
 * (steering): its node key plus the collapsed preview line, absent when the
 * node carries no text. */
function questionOf(chat: ChatSnapshot, keys: readonly string[]): { key: string; text: string | undefined } | undefined {
  for (const key of keys) {
    const node = chat.nodes.get(key)
    if (node?.kind !== 'user' && node?.kind !== 'steering') continue
    const content = (node.data as { content?: readonly { type: string; text?: unknown }[] } | undefined)?.content
    if (content === undefined) return { key, text: undefined }
    const text = content
      .filter(block => block.type === 'text' && typeof block.text === 'string')
      .map(block => block.text as string)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim()
    return { key, text: text.length === 0 ? undefined : text }
  }
  return undefined
}

/** Complete first sentence of a question, split at the first sentence terminator. */
function firstSentence(text: string): string {
  const end = text.search(/[。！？!?.]/)
  if (end <= 0) return text
  return text.slice(0, end + 1)
}

/** Single-line preview: the complete first sentence, capped with an ellipsis. */
function summarize(text: string): string {
  const preview = firstSentence(text)
  return preview.length > SUMMARY_MAX_CHARS
    ? `${preview.slice(0, SUMMARY_MAX_CHARS)}…`
    : preview
}

/**
 * Derive the rail facts from the current chat window. Ticks exist only for
 * turns whose question node is in the window, so a jump always lands on the
 * question, never on a preceding reply or reasoning row; a turn whose
 * question is still on an older page stays unloaded.
 * @param chat - the current conversation snapshot.
 * @param totalTurns - whole-log turn count from the `sessionStats` projection; undefined without it.
 * @returns all turns in ascending order, loaded ticks and unloaded entries interleaved.
 */
export function deriveTurnProgress(chat: ChatSnapshot, totalTurns: number | undefined): TurnProgress {
  const entries: TurnRailEntry[] = []
  const loaded = new Set<number>()
  for (const turn of chat.timeline.turnOrder) {
    const keys = chat.locations.getTurn(turn)
    if (keys[0] === undefined) continue
    loaded.add(turn)
    const question = questionOf(chat, keys)
    if (question === undefined) {
      entries.push({ kind: 'unloaded', turn })
      continue
    }
    entries.push(question.text === undefined
      ? { kind: 'tick', turn, key: question.key }
      : { kind: 'tick', turn, key: question.key, summary: summarize(question.text) })
  }
  if (totalTurns !== undefined) {
    for (let turn = 1; turn <= totalTurns; turn++) {
      if (!loaded.has(turn)) entries.push({ kind: 'unloaded', turn })
    }
  }
  entries.sort((left, right) => left.turn - right.turn)
  return { entries }
}
