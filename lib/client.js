window.__ModuleLoader__.load({
	id: "@huanghanheng/dsh-ui-turn-rail",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		let react = require("react");
		let react_jsx_runtime = require("react/jsx-runtime");
		//#region ../../../../dsh-ui-turn-rail/src/client/turn-progress-model.ts
		/** Single-line question preview cap. */
		const SUMMARY_MAX_CHARS = 60;
		/** First question of a turn — a typed user message or a picked AI option
		* (steering): its node key plus the collapsed preview line, absent when the
		* node carries no text. */
		function questionOf(chat, keys) {
			for (const key of keys) {
				const node = chat.nodes.get(key);
				if (node?.kind !== "user" && node?.kind !== "steering") continue;
				const content = node.data?.content;
				if (content === void 0) return {
					key,
					text: void 0
				};
				const text = content.filter((block) => block.type === "text" && typeof block.text === "string").map((block) => block.text).join(" ").replace(/\s+/g, " ").trim();
				return {
					key,
					text: text.length === 0 ? void 0 : text
				};
			}
		}
		/** Complete first sentence of a question, split at the first sentence terminator. */
		function firstSentence(text) {
			const end = text.search(/[。！？!?.]/);
			if (end <= 0) return text;
			return text.slice(0, end + 1);
		}
		/** Single-line preview: the complete first sentence, capped with an ellipsis. */
		function summarize(text) {
			const preview = firstSentence(text);
			return preview.length > SUMMARY_MAX_CHARS ? `${preview.slice(0, SUMMARY_MAX_CHARS)}…` : preview;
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
		function deriveTurnProgress(chat, totalTurns) {
			const entries = [];
			const loaded = /* @__PURE__ */ new Set();
			for (const turn of chat.timeline.turnOrder) {
				const keys = chat.locations.getTurn(turn);
				if (keys[0] === void 0) continue;
				loaded.add(turn);
				const question = questionOf(chat, keys);
				if (question === void 0) {
					entries.push({
						kind: "unloaded",
						turn
					});
					continue;
				}
				entries.push(question.text === void 0 ? {
					kind: "tick",
					turn,
					key: question.key
				} : {
					kind: "tick",
					turn,
					key: question.key,
					summary: summarize(question.text)
				});
			}
			if (totalTurns !== void 0) {
				for (let turn = 1; turn <= totalTurns; turn++) if (!loaded.has(turn)) entries.push({
					kind: "unloaded",
					turn
				});
			}
			entries.sort((left, right) => left.turn - right.turn);
			return { entries };
		}
		//#endregion
		//#region \0dsh-css:/home/henry/code/dsh-ui-turn-rail/src/client/TurnProgressBar.module.css.mjs
		const css = ".x6waLq_rail{z-index:1;height:0;position:sticky;top:18px}.x6waLq_rail:before{content:\"\";background:var(--dsw-alias-border-l2);width:2px;height:160px;position:absolute;top:0;left:19px}.x6waLq_dots{scrollbar-gutter:stable;flex-direction:column;align-items:center;width:24px;max-height:160px;display:flex;position:absolute;top:0;left:10px;overflow-y:auto}.x6waLq_dots::-webkit-scrollbar{width:4px}.x6waLq_tick{cursor:pointer;background:0 0;flex:none;width:20px;height:16px;padding:0;transition:background .12s;position:relative}.x6waLq_tick:before,.x6waLq_placeholder:before{content:\"\";border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);border-radius:999px;width:9px;height:9px;position:absolute;top:50%;left:50%;transform:translate(-50%,-50%)}.x6waLq_tick:hover{background:var(--dsw-alias-interactive-bg-hover)}.x6waLq_active:before{background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary)}.x6waLq_placeholder{}.x6waLq_placeholder:before{border-style:dashed}";
		const tagId = "@huanghanheng/dsh-ui-turn-rail/TurnProgressBar.module.css";
		if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId) + "]") === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "@huanghanheng/dsh-ui-turn-rail";
			tag.dataset.pluginCss = tagId;
			tag.textContent = css;
			document.head.appendChild(tag);
		}
		var TurnProgressBar_module_css_default = {
			"active": "x6waLq_active",
			"dots": "x6waLq_dots",
			"placeholder": "x6waLq_placeholder",
			"rail": "x6waLq_rail",
			"tick": "x6waLq_tick"
		};
		//#endregion
		//#region ../../../../dsh-ui-turn-rail/src/client/TurnProgressBar.tsx
		/**
		* Turn progress rail: a sticky dot strip over the conversation scrollport
		* with one dot per turn and dashed placeholders for turns whose question is
		* not in the window yet. The dot window shows about ten entries and scrolls
		* internally; the active turn's dot follows into view as the reader moves. A
		* loaded dot scrolls the transcript to that turn's question; one placeholder
		* click pages older history all the way to the target turn and lands on its
		* question.
		*/
		/** Hard page cap for one placeholder click; 500 pages × 50 messages covers any real transcript. */
		const MAX_LOAD_PAGES = 500;
		/** The rail's composed props: the chat view's owner currency plus the standard kit and locale seat. */
		function TurnProgressBar({ currentTurn, loadingOlder, hasMore, onJump, onLoadOlder, useSession, useProjection, t }) {
			const dotsRef = (0, react.useRef)(null);
			(0, react.useEffect)(() => {
				const container = dotsRef.current;
				if (container === null || currentTurn === void 0) return;
				const active = container.querySelector(`[data-turn="${currentTurn}"]`);
				if (active === null) return;
				const target = active.offsetTop + active.offsetHeight / 2 - container.clientHeight / 2;
				container.scrollTop = Math.max(0, Math.min(target, container.scrollHeight - container.clientHeight));
			}, [currentTurn]);
			const chat = useSession((s) => s.chat);
			const totalTurns = useProjection("sessionStats")?.turns;
			const { entries } = (0, react.useMemo)(() => deriveTurnProgress(chat, totalTurns), [chat, totalTurns]);
			const [loadTargetTurn, setLoadTargetTurn] = (0, react.useState)(void 0);
			const pagesRef = (0, react.useRef)(0);
			(0, react.useEffect)(() => {
				const target = loadTargetTurn;
				if (target === void 0 || loadingOlder) return;
				const loaded = entries.find((entry) => entry.kind === "tick" && entry.turn === target);
				if (loaded !== void 0) {
					setLoadTargetTurn(void 0);
					onJump(loaded.key);
					return;
				}
				if (!hasMore) {
					setLoadTargetTurn(void 0);
					return;
				}
				pagesRef.current += 1;
				if (pagesRef.current > MAX_LOAD_PAGES) {
					setLoadTargetTurn(void 0);
					return;
				}
				onLoadOlder();
			}, [
				loadTargetTurn,
				loadingOlder,
				hasMore,
				entries,
				onJump,
				onLoadOlder
			]);
			const turnLabel = (turn) => t("turn", { turn: String(turn) });
			const tickLabel = (tick) => tick.summary === void 0 ? turnLabel(tick.turn) : t("summary", {
				turn: String(tick.turn),
				summary: tick.summary
			});
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: TurnProgressBar_module_css_default.rail,
				role: "navigation",
				"aria-label": t("bar"),
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					ref: dotsRef,
					className: TurnProgressBar_module_css_default.dots,
					children: entries.map((entry) => entry.kind === "unloaded" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						type: "button",
						"data-turn": entry.turn,
						className: TurnProgressBar_module_css_default.placeholder,
						"aria-label": t("unloaded", { turn: String(entry.turn) }),
						title: t("unloadedHint"),
						onClick: () => {
							pagesRef.current = 0;
							setLoadTargetTurn(entry.turn);
						}
					}, `unloaded-${entry.turn}`) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						type: "button",
						"data-turn": entry.turn,
						className: entry.turn === currentTurn ? `${TurnProgressBar_module_css_default.tick} ${TurnProgressBar_module_css_default.active}` : TurnProgressBar_module_css_default.tick,
						"aria-label": t("jump", { turnLabel: turnLabel(entry.turn) }),
						title: tickLabel(entry),
						onClick: () => onJump(entry.key)
					}, entry.key))
				})
			});
		}
		//#endregion
		//#region ../../../../dsh-ui-turn-rail/src/client/locales.ts
		/**
		* Turn-rail copy, both languages. The widget's namespace rides the `turnRail`
		* locale namespace declared in the client entry's `LocaleNamespaceMap` merge.
		*/
		/** Chinese dictionary. */
		const zh = {
			"bar": "对话轮次导航",
			"turn": "第 {turn} 轮",
			"summary": "第 {turn} 轮：{summary}",
			"jump": "跳转到{turnLabel}",
			"unloaded": "第 {turn} 轮（未加载）",
			"unloadedHint": "点击加载更早历史"
		};
		/** English dictionary. */
		const en = {
			"bar": "Conversation turn navigation",
			"turn": "Turn {turn}",
			"summary": "Turn {turn}: {summary}",
			"jump": "Jump to {turnLabel}",
			"unloaded": "Turn {turn} (not loaded)",
			"unloadedHint": "Click to load earlier history"
		};
		//#endregion
		//#region ../../../../dsh-ui-turn-rail/src/client/index.ts
		/** Dictionary namespace owned by this plugin. */
		const NS = "turnRail";
		/** Required services: the slot ledger and copy. */
		const inject = ["slots", "locale"];
		/**
		* Client plugin body: register the dictionaries and the rail widget.
		* @param ctx - client root context.
		*/
		function apply(ctx) {
			ctx.effect(() => ctx.locale.register(NS, {
				zh,
				en
			}), "ui-turn-rail: dictionaries");
			ctx.slots.inject("conversation.chat.rail", () => ctx.slots.register({
				name: "conversation.chat.rail",
				locale: NS
			}, TurnProgressBar));
		}
		//#endregion
		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	}
});

//# sourceMappingURL=client.js.map