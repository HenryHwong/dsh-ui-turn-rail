/**
 * Turn progress rail: a sticky dot strip over the conversation scrollport
 * with one dot per turn and dashed placeholders for turns whose question is
 * not in the window yet. The dot window shows about ten entries and scrolls
 * internally; the active turn's dot follows into view as the reader moves. A
 * loaded dot scrolls the transcript to that turn's question; one placeholder
 * click pages older history all the way to the target turn and lands on its
 * question.
 */

import { useEffect, useMemo, useRef, useState } from 'react'
import type { ChatTurnRailOwnerProps } from '@deepseek-ai/dsh-client-ui-conversation/client'
import type { PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
// Type-only: pulls the sessionStats projection merge so useProjection('sessionStats') resolves.
import type {} from '@deepseek-ai/dsh-session-stats/client'
import { deriveTurnProgress, type TurnRailEntry } from './turn-progress-model.ts'
import css from './TurnProgressBar.module.css'

/** Hard page cap for one placeholder click; 500 pages × 50 messages covers any real transcript. */
const MAX_LOAD_PAGES = 500

/** The rail's composed props: the chat view's owner currency plus the standard kit and locale seat. */
export function TurnProgressBar({
  currentTurn, loadingOlder, hasMore, onJump, onLoadOlder,
  useSession, useProjection, t,
}: ChatTurnRailOwnerProps & PropsRuntime<'conversation.chat.rail'> & PropsLocale<'turnRail'>) {
  const dotsRef = useRef<HTMLDivElement | null>(null)

  // Keep the active dot inside the visible window as the reader moves.
  useEffect(() => {
    const container = dotsRef.current
    if (container === null || currentTurn === undefined) return
    const active = container.querySelector<HTMLElement>(`[data-turn="${currentTurn}"]`)
    if (active === null) return
    const target = active.offsetTop + active.offsetHeight / 2 - container.clientHeight / 2
    container.scrollTop = Math.max(0, Math.min(target, container.scrollHeight - container.clientHeight))
  }, [currentTurn])

  // Derive the rail facts from the live chat window, like the chat view does.
  const chat = useSession(s => s.chat)
  const totalTurns = useProjection('sessionStats')?.turns
  const { entries } = useMemo(
    () => deriveTurnProgress(chat, totalTurns),
    [chat, totalTurns],
  )

  // One placeholder click loads every older page until the target turn's
  // question is in the window (the turn becomes a tick), then jumps straight
  // to that question row. A tick exists only when the question node is in the
  // window, so the loop stops as soon as it appears; a turn that never had a
  // question pages to the end of history and stops without a jump.
  const [loadTargetTurn, setLoadTargetTurn] = useState<number | undefined>(undefined)
  const pagesRef = useRef(0)
  useEffect(() => {
    const target = loadTargetTurn
    if (target === undefined || loadingOlder) return
    const loaded = entries.find(
      (entry): entry is Extract<TurnRailEntry, { kind: 'tick' }> =>
        entry.kind === 'tick' && entry.turn === target,
    )
    if (loaded !== undefined) {
      setLoadTargetTurn(undefined)
      onJump(loaded.key)
      return
    }
    if (!hasMore) {
      setLoadTargetTurn(undefined)
      return
    }
    pagesRef.current += 1
    if (pagesRef.current > MAX_LOAD_PAGES) {
      setLoadTargetTurn(undefined)
      return
    }
    void onLoadOlder()
  }, [loadTargetTurn, loadingOlder, hasMore, entries, onJump, onLoadOlder])

  const turnLabel = (turn: number): string => t('turn', { turn: String(turn) })
  const tickLabel = (tick: Extract<TurnRailEntry, { kind: 'tick' }>): string => tick.summary === undefined
    ? turnLabel(tick.turn)
    : t('summary', { turn: String(tick.turn), summary: tick.summary })
  return (
    <div className={css.rail} role="navigation" aria-label={t('bar')}>
      <div ref={dotsRef} className={css.dots}>
        {entries.map(entry => entry.kind === 'unloaded'
          ? (
            <button
              key={`unloaded-${entry.turn}`}
              type="button"
              data-turn={entry.turn}
              className={css.placeholder}
              aria-label={t('unloaded', { turn: String(entry.turn) })}
              title={`${t('unloaded', { turn: String(entry.turn) })} · ${t('unloadedHint')}`}
              onClick={() => {
                pagesRef.current = 0
                setLoadTargetTurn(entry.turn)
              }}
            />
          )
          : (
            <button
              key={entry.key}
              type="button"
              data-turn={entry.turn}
              className={entry.turn === currentTurn ? `${css.tick} ${css.active}` : css.tick}
              aria-label={t('jump', { turnLabel: turnLabel(entry.turn) })}
              title={tickLabel(entry)}
              onClick={() => onJump(entry.key)}
            />
          ))}
      </div>
    </div>
  )
}
