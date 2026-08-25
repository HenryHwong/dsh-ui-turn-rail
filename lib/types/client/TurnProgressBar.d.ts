/**
 * Turn progress rail: a sticky dot strip over the conversation scrollport
 * with one dot per loaded turn and dashed placeholders for whole-log turns
 * still outside the window. The dot window shows about ten entries and
 * scrolls internally; the active turn's dot follows into view as the reader
 * moves. A loaded dot scrolls the transcript to that turn's first question;
 * one placeholder click pages older history all the way to the target turn
 * and lands on its question.
 */
import type { ChatTurnRailOwnerProps } from '@deepseek-ai/dsh-client-ui-conversation/client';
import type { PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots';
/** The rail's composed props: the chat view's owner currency plus the standard kit and locale seat. */
export declare function TurnProgressBar({ currentTurn, loadingOlder, hasMore, onJump, onLoadOlder, useSession, useProjection, t, }: ChatTurnRailOwnerProps & PropsRuntime<'conversation.chat.rail'> & PropsLocale<'turnRail'>): import("react").JSX.Element;
//# sourceMappingURL=TurnProgressBar.d.ts.map