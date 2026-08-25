import { TurnProgressBar } from "./TurnProgressBar.js";
import { en, zh } from "./locales.js";
/** Dictionary namespace owned by this plugin. */
const NS = 'turnRail';
/** Required services: the slot ledger and copy. */
export const inject = ['slots', 'locale'];
/**
 * Client plugin body: register the dictionaries and the rail widget.
 * @param ctx - client root context.
 */
export function apply(ctx) {
    ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'ui-turn-rail: dictionaries');
    ctx.slots.inject('conversation.chat.rail', () => ctx.slots.register({
        name: 'conversation.chat.rail',
        locale: NS,
    }, TurnProgressBar));
}
//# sourceMappingURL=index.js.map