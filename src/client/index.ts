/**
 * Turn-rail surface plugin, browser half: registers the turn progress rail
 * into the `conversation.chat.rail` seat declared by ui-conversation's chat
 * view. The view derives the ticks and hands the gestures; this half only
 * renders the strip, owns its copy, and disposes with the plugin fiber.
 */
import type { ClientContext } from '@deepseek-ai/dsh-client-runtime/client'
// Type-only: pulls ui-conversation's rail slot declaration and the locale
// plugin's Context merge (ctx.locale).
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import { TurnProgressBar } from './TurnProgressBar.tsx'
import { en, zh, type TurnRailKey } from './locales.ts'

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap {
    /** The turn rail's copy. */
    turnRail: TurnRailKey
  }
}

/** Dictionary namespace owned by this plugin. */
const NS = 'turnRail'

/** Required services: the slot ledger and copy. */
export const inject = ['slots', 'locale']

/**
 * Client plugin body: register the dictionaries and the rail widget.
 * @param ctx - client root context.
 */
export function apply(ctx: ClientContext): void {
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'ui-turn-rail: dictionaries')

  ctx.slots.inject('conversation.chat.rail', () => ctx.slots.register({
    name: 'conversation.chat.rail',
    locale: NS,
  }, TurnProgressBar))
}
