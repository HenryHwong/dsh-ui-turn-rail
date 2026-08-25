/**
 * Package-owned invariant companion for `@deepseek-ai/dsh-client-ui-turn-rail`.
 * @module @deepseek-ai/dsh-client-ui-turn-rail/invariant
 */

/* jscpd:ignore-start */
import type { Context } from '@deepseek-ai/cordis'
import type { InvariantInstaller } from '@deepseek-ai/dsh-invariants'

const PACKAGE_NAME = '@deepseek-ai/dsh-client-ui-turn-rail'

/** Cordis companion plugin name. */
export const name = 'ui-turn-rail-invariant'
/** Service required before the companion can reserve package ownership. */
export const inject = ['invariants']

/**
 * No runtime invariant: the package owns a pure presentational widget whose
 * facts arrive as slot owner props from the chat view (the chat view derives
 * them from the session log), so the turn/tick relationships the widget
 * renders are owned and runtime-checked by dsh-client-ui-conversation, not
 * here.
 */
const install: InvariantInstaller = () => {}

/**
 * Register this package's invariant companion.
 * @param ctx - Cordis context carrying the invariant service.
 * @returns the installed registration's disposer after setup succeeds.
 */
export const apply = (ctx: Context): Promise<() => void> =>
  Promise.resolve(ctx.invariants.register(PACKAGE_NAME, install))
/* jscpd:ignore-end */
