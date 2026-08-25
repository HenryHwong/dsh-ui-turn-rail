/**
 * Turn-progress derivation for the conversation rail: one tick per loaded
 * turn keyed to its first user-question node (the jump target), plus
 * placeholder turn numbers for whole-log turns the loaded window has not
 * paged in yet.
 *
 * @module @deepseek-ai/dsh-client-ui-turn-rail/turn-progress-model
 */
/** Single-line question preview cap. */
const SUMMARY_MAX_CHARS = 60;
/** First question of a turn — a typed user message or a picked AI option
 * (steering): its node key plus the collapsed preview line. */
function questionOf(chat, keys) {
    for (const key of keys) {
        const node = chat.nodes.get(key);
        if (node?.kind !== 'user' && node?.kind !== 'steering')
            continue;
        const content = node.data?.content;
        if (content === undefined)
            continue;
        const text = content
            .filter(block => block.type === 'text' && typeof block.text === 'string')
            .map(block => block.text)
            .join(' ')
            .replace(/\s+/g, ' ')
            .trim();
        if (text.length === 0)
            continue;
        return { key, text };
    }
    return undefined;
}
/**
 * Derive the rail facts from the current chat window. Ticks target the
 * turn's first question (typed or picked from AI options) so a jump lands
 * on the question, never on a preceding context or reasoning row.
 * @param chat - the current conversation snapshot.
 * @param totalTurns - whole-log turn count from the `sessionStats` projection; undefined without it.
 * @returns the tick list and placeholder turns.
 */
export function deriveTurnProgress(chat, totalTurns) {
    const ticks = [];
    for (const turn of chat.timeline.turnOrder) {
        const keys = chat.locations.getTurn(turn);
        const first = keys[0];
        if (first === undefined)
            continue;
        const question = questionOf(chat, keys);
        if (question === undefined) {
            ticks.push({ turn, key: first });
            continue;
        }
        const summary = question.text.length > SUMMARY_MAX_CHARS
            ? `${question.text.slice(0, SUMMARY_MAX_CHARS)}…`
            : question.text;
        ticks.push({ turn, key: question.key, summary });
    }
    const loaded = new Set(ticks.map(tick => tick.turn));
    const placeholders = [];
    if (totalTurns !== undefined) {
        for (let turn = 1; turn <= totalTurns; turn++) {
            if (!loaded.has(turn))
                placeholders.push(turn);
        }
    }
    return { ticks, placeholders };
}
//# sourceMappingURL=turn-progress-model.js.map