/**
 * Turn-rail copy, both languages. The widget's namespace rides the `turnRail`
 * locale namespace declared in the client entry's `LocaleNamespaceMap` merge.
 */

/** Chinese dictionary. */
export const zh = {
  'bar': '对话轮次导航',
  'turn': '第 {turn} 轮',
  'summary': '第 {turn} 轮：{summary}',
  'jump': '跳转到{turnLabel}',
  'unloaded': '第 {turn} 轮（未加载）',
  'unloadedHint': '点击加载更早历史',
}

/** English dictionary. */
export const en = {
  'bar': 'Conversation turn navigation',
  'turn': 'Turn {turn}',
  'summary': 'Turn {turn}: {summary}',
  'jump': 'Jump to {turnLabel}',
  'unloaded': 'Turn {turn} (not loaded)',
  'unloadedHint': 'Click to load earlier history',
}

/** Dictionary key union for the `turnRail` namespace. */
export type TurnRailKey = keyof typeof zh
