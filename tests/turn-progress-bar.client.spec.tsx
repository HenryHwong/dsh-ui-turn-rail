// @vitest-environment jsdom
/**
 * Turn rail component: loaded ticks jump to their turn's question row,
 * placeholder clicks page older history until the target loads (one click),
 * the active tick follows the current turn, and the dot window keeps the
 * active dot in view.
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ChatSnapshot } from '@deepseek-ai/dsh-client-runtime/client'
// Type-only: pulls the LocaleNamespaceMap merge so PropsLocale<'turnRail'> resolves.
import type {} from '../src/client/index.ts'
import { TurnProgressBar } from '../src/client/TurnProgressBar.tsx'

afterEach(cleanup)

const t = (key: string, params?: Record<string, string | number>): string => {
  const templates: Record<string, string> = {
    'bar': 'Conversation turn navigation',
    'turn': 'Turn {turn}',
    'summary': 'Turn {turn}: {summary}',
    'jump': 'Jump to {turnLabel}',
    'unloaded': 'Turn {turn} (not loaded)',
    'unloadedHint': 'Click to load earlier history',
  }
  let text = templates[key] ?? key
  for (const [name, value] of Object.entries(params ?? {})) {
    text = text.replaceAll(`{${name}}`, String(value))
  }
  return text
}

interface FixtureNode {
  kind: string
  data?: { content?: readonly { type: 'text'; text: string }[] }
}

function chatOf(turns: Record<number, string[]>, nodes: Record<string, FixtureNode> = {}): ChatSnapshot {
  const turnOrder = Object.keys(turns).map(Number).sort((a, b) => a - b)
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

const QUESTION = { kind: 'user', data: { content: [{ type: 'text', text: 'Fix the billing display' }] } } as const

/** Render the rail with a fake standard kit over one chat snapshot. */
function renderRail(over: {
  chat?: ChatSnapshot
  totalTurns?: number
  currentTurn?: number
  loadingOlder?: boolean
  hasMore?: boolean
  onJump?: ReturnType<typeof vi.fn>
  onLoadOlder?: ReturnType<typeof vi.fn>
} = {}) {
  const chat = over.chat ?? chatOf({ 1: ['q1'] }, { q1: QUESTION })
  const useSession = ((selector: (snapshot: { chat: ChatSnapshot }) => unknown) => selector({ chat })) as never
  const useProjection = (() => over.totalTurns === undefined ? undefined : { turns: over.totalTurns }) as never
  return render(<TurnProgressBar
    currentTurn={over.currentTurn}
    loadingOlder={over.loadingOlder ?? false}
    hasMore={over.hasMore ?? false}
    onJump={over.onJump as never ?? vi.fn() as never}
    onLoadOlder={over.onLoadOlder as never ?? vi.fn().mockResolvedValue(undefined) as never}
    useSession={useSession}
    useProjection={useProjection}
    sessionId={undefined as never}
    useInput={undefined as never}
    inputActions={undefined as never}
    useSessions={undefined as never}
    useWorkspaces={undefined as never}
    t={t as never}
  />)
}

describe('TurnProgressBar', () => {
  it('renders loaded ticks keyed to question rows and fires onJump', () => {
    const onJump = vi.fn()
    renderRail({
      chat: chatOf({ 1: ['q1', 'a1'], 2: ['q2'] }, { q1: QUESTION, a1: { kind: 'assistant' }, q2: QUESTION }),
      onJump,
    })
    const rail = screen.getByRole('navigation', { name: 'Conversation turn navigation' })
    expect(rail).toBeDefined()
    const tick = screen.getByRole('button', { name: 'Jump to Turn 1' })
    fireEvent.click(tick)
    expect(onJump).toHaveBeenCalledWith('q1')
  })

  it('pages on one placeholder click until the turn loads, then jumps to its question', () => {
    const onLoadOlder = vi.fn().mockResolvedValue(undefined)
    const onJump = vi.fn()
    renderRail({ chat: chatOf({ 3: ['q3'] }, { q3: QUESTION }), totalTurns: 3, hasMore: true, onLoadOlder, onJump })
    fireEvent.click(screen.getByRole('button', { name: 'Turn 1 (not loaded)' }))
    // First page requested immediately.
    expect(onLoadOlder).toHaveBeenCalledTimes(1)
  })

  it('pages repeatedly until the target turn loads, then jumps to its question', () => {
    const onLoadOlder = vi.fn().mockResolvedValue(undefined)
    const onJump = vi.fn()
    const kit = {
      onJump: onJump as never,
      onLoadOlder: onLoadOlder as never,
      useProjection: (() => ({ turns: 3 })) as never,
      sessionId: undefined as never,
      useInput: undefined as never,
      inputActions: undefined as never,
      useSessions: undefined as never,
      useWorkspaces: undefined as never,
      t: t as never,
    }
    const { rerender } = renderRail({ chat: chatOf({ 3: ['q3'] }, { q3: QUESTION }), totalTurns: 3, hasMore: true, onLoadOlder: onLoadOlder as never, onJump: onJump as never })
    fireEvent.click(screen.getByRole('button', { name: 'Turn 1 (not loaded)' }))
    expect(onLoadOlder).toHaveBeenCalledTimes(1)
    // Page 1 lands: turn 2 arrives, turn 1 still missing → pages again.
    rerender(<TurnProgressBar
      currentTurn={undefined}
      loadingOlder={false}
      hasMore={true}
      {...kit}
      useSession={((selector: (snapshot: { chat: ChatSnapshot }) => unknown) => selector({ chat: chatOf({ 2: ['q2'], 3: ['q3'] }, { q2: QUESTION, q3: QUESTION }) })) as never}
    />)
    expect(onLoadOlder).toHaveBeenCalledTimes(2)
    // Page 2 lands: turn 1 arrives → one jump to its question, no more paging.
    rerender(<TurnProgressBar
      currentTurn={undefined}
      loadingOlder={false}
      hasMore={false}
      {...kit}
      useSession={((selector: (snapshot: { chat: ChatSnapshot }) => unknown) => selector({ chat: chatOf({ 1: ['q1'], 2: ['q2'], 3: ['q3'] }, { q1: QUESTION, q2: QUESTION, q3: QUESTION }) })) as never}
    />)
    expect(onLoadOlder).toHaveBeenCalledTimes(2)
    expect(onJump).toHaveBeenCalledWith('q1')
  })

  it('keeps paging past a page boundary until the target question loads', () => {
    const onLoadOlder = vi.fn().mockResolvedValue(undefined)
    const onJump = vi.fn()
    const kit = {
      onJump: onJump as never,
      onLoadOlder: onLoadOlder as never,
      useProjection: (() => ({ turns: 2 })) as never,
      sessionId: undefined as never,
      useInput: undefined as never,
      inputActions: undefined as never,
      useSessions: undefined as never,
      useWorkspaces: undefined as never,
      t: t as never,
    }
    const { rerender } = renderRail({
      chat: chatOf({ 2: ['a2'] }, { a2: { kind: 'assistant' } }),
      totalTurns: 2, hasMore: true, onLoadOlder: onLoadOlder as never, onJump: onJump as never,
    })
    fireEvent.click(screen.getByRole('button', { name: 'Turn 1 (not loaded)' }))
    expect(onLoadOlder).toHaveBeenCalledTimes(1)
    // Page 1 lands but only the turn's assistant node: the tick exists yet
    // carries no summary, so the loop must page again, not jump.
    rerender(<TurnProgressBar
      currentTurn={undefined}
      loadingOlder={false}
      hasMore={true}
      {...kit}
      useSession={((selector: (snapshot: { chat: ChatSnapshot }) => unknown) => selector({ chat: chatOf({ 1: ['a1'], 2: ['a2'] }, { a1: { kind: 'assistant' }, a2: { kind: 'assistant' } }) })) as never}
    />)
    expect(onLoadOlder).toHaveBeenCalledTimes(2)
    // Page 2 lands the user question: the summary appears and the jump fires.
    rerender(<TurnProgressBar
      currentTurn={undefined}
      loadingOlder={false}
      hasMore={false}
      {...kit}
      useSession={((selector: (snapshot: { chat: ChatSnapshot }) => unknown) => selector({ chat: chatOf({ 1: ['q1', 'a1'], 2: ['a2'] }, { q1: QUESTION, a1: { kind: 'assistant' }, a2: { kind: 'assistant' } }) })) as never}
    />)
    expect(onLoadOlder).toHaveBeenCalledTimes(2)
    expect(onJump).toHaveBeenCalledWith('q1')
  })

  it('shows the question summary as the tick tooltip', () => {
    renderRail({})
    expect(screen.getByRole('button', { name: 'Jump to Turn 1' }).title)
      .toBe('Turn 1: Fix the billing display')
  })

  it('shows the turn number and load hint on an unloaded dot tooltip', () => {
    renderRail({ chat: chatOf({ 2: ['q2'] }, { q2: QUESTION }), totalTurns: 2, hasMore: true })
    expect(screen.getByRole('button', { name: 'Turn 1 (not loaded)' }).title)
      .toBe('Turn 1 (not loaded) · Click to load earlier history')
  })

  it('keeps the rail mounted with an empty dot set', () => {
    renderRail({ chat: chatOf({}) })
    expect(screen.getByRole('navigation')).toBeDefined()
  })

  it('scrolls the active dot into the visible window', () => {
    const turns = Object.fromEntries(
      Array.from({ length: 20 }, (_, index) => [index + 1, [`n${index + 1}`]]),
    )
    const nodes = Object.fromEntries(
      Array.from({ length: 20 }, (_, index) => [`n${index + 1}`, { kind: 'assistant' } as FixtureNode]),
    )
    const { container, rerender } = renderRail({ chat: chatOf(turns, nodes), currentTurn: 1 })
    const dots = container.querySelector('[class*="dots"]') as HTMLElement
    const active = dots.querySelector('[data-turn="12"]') as HTMLElement
    // jsdom has no layout: give the window and the active dot real metrics so
    // the follow effect can center it (11 rows above * 16px + half a row
    // − half the 160px window = 104, inside the 160px scroll range).
    Object.defineProperty(dots, 'clientHeight', { value: 160, configurable: true })
    Object.defineProperty(dots, 'scrollHeight', { value: 20 * 16, configurable: true })
    Object.defineProperty(active, 'offsetTop', { value: 11 * 16, configurable: true })
    Object.defineProperty(active, 'offsetHeight', { value: 16, configurable: true })
    rerender(<TurnProgressBar
      currentTurn={12}
      loadingOlder={false}
      hasMore={false}
      onJump={vi.fn() as never}
      onLoadOlder={vi.fn() as never}
      useSession={((selector: (snapshot: { chat: ChatSnapshot }) => unknown) => selector({ chat: chatOf(turns, nodes) })) as never}
      useProjection={(() => undefined) as never}
      sessionId={undefined as never}
      useInput={undefined as never}
      inputActions={undefined as never}
      useSessions={undefined as never}
      useWorkspaces={undefined as never}
      t={t as never}
    />)
    expect(dots.scrollTop).toBe(11 * 16 + 8 - 80)
  })
})
