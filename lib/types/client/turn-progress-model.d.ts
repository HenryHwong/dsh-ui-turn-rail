/**
 * Turn-progress derivation for the conversation rail: one tick per loaded
 * turn keyed to its first user-question node (the jump target), plus
 * placeholder turn numbers for whole-log turns the loaded window has not
 * paged in yet.
 *
 * @module @deepseek-ai/dsh-client-ui-turn-rail/turn-progress-model
 */
import type { ChatSnapshot } from '@deepseek-ai/dsh-client-runtime/client';
/** One loaded turn's rail tick; `key` is the jump target (the turn's first user-question node). */
export interface TurnProgressTick {
    turn: number;
    key: string;
    /** Single-line preview of the turn's first user question; absent when the window holds no user text. */
    summary?: string;
}
/** The rail's derived facts over one chat snapshot. */
export interface TurnProgress {
    /** Loaded turns in window order (oldest first), one tick each. */
    ticks: TurnProgressTick[];
    /** Whole-log turns the window has not loaded, ascending; empty without the sessionStats projection. */
    placeholders: number[];
}
/**
 * Derive the rail facts from the current chat window. Ticks target the
 * turn's first question (typed or picked from AI options) so a jump lands
 * on the question, never on a preceding context or reasoning row.
 * @param chat - the current conversation snapshot.
 * @param totalTurns - whole-log turn count from the `sessionStats` projection; undefined without it.
 * @returns the tick list and placeholder turns.
 */
export declare function deriveTurnProgress(chat: ChatSnapshot, totalTurns: number | undefined): TurnProgress;
//# sourceMappingURL=turn-progress-model.d.ts.map