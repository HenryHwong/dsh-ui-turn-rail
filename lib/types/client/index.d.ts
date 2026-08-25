/**
 * Turn-rail surface plugin, browser half: registers the turn progress rail
 * into the `conversation.chat.rail` seat declared by ui-conversation's chat
 * view. The view derives the ticks and hands the gestures; this half only
 * renders the strip, owns its copy, and disposes with the plugin fiber.
 */
import type { ClientContext } from '@deepseek-ai/dsh-client-runtime/client';
import { type TurnRailKey } from './locales.ts';
declare module '@deepseek-ai/dsh-client-ui-slots' {
    interface LocaleNamespaceMap {
        /** The turn rail's copy. */
        turnRail: TurnRailKey;
    }
}
/** Required services: the slot ledger and copy. */
export declare const inject: string[];
/**
 * Client plugin body: register the dictionaries and the rail widget.
 * @param ctx - client root context.
 */
export declare function apply(ctx: ClientContext): void;
//# sourceMappingURL=index.d.ts.map