/**
 * Turn-progress derivation for the conversation rail: one entry per turn in
 * ascending order. A turn whose question is in the loaded window gets a tick
 * keyed to that question node (the jump target); a turn whose question has
 * not been paged in yet gets an unloaded entry that deep-loads on click.
 *
 * @module @huanghanheng/dsh-ui-turn-rail/turn-progress-model
 */
import type { ChatSnapshot } from '@deepseek-ai/dsh-client-runtime/client';
/** One loaded turn's rail tick; `key` is its in-window question node. */
export interface TurnProgressTick {
    turn: number;
    key: string;
    /** Single-line preview of the question; absent when it carries no text. */
    summary?: string;
}
/** One rail entry: a loaded tick or a turn whose question is not in the window. */
export type TurnRailEntry = ({
    kind: 'tick';
} & TurnProgressTick) | {
    kind: 'unloaded';
    turn: number;
};
/** The rail's derived facts over one chat snapshot. */
export interface TurnProgress {
    /** All turns in ascending order, loaded ticks and unloaded entries interleaved. */
    entries: TurnRailEntry[];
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
export declare function deriveTurnProgress(chat: ChatSnapshot, totalTurns: number | undefined): TurnProgress;
//# sourceMappingURL=turn-progress-model.d.ts.map