#!/usr/bin/env bash
# Apply the host instrumentation (the conversation.chat.rail seat) to a
# DeepSeek Harness checkout. The rail plugin needs this seat; it cannot be
# delivered as a plugin because it edits ui-conversation's slot contract and
# ChatView source.
set -euo pipefail

PATCH_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/patches"

if [[ $# -gt 1 ]]; then
  echo "usage: $0 [harness-checkout]" >&2
  exit 2
fi
checkout="${1:-$PWD}"

if [[ ! -d "$checkout/.git" ]]; then
  echo "error: $checkout is not a git checkout" >&2
  exit 1
fi

patch="$PATCH_DIR/chat-rail-seat.patch"
if ! git -C "$checkout" apply --check "$patch" 2>/dev/null; then
  echo "error: the patch does not apply cleanly to $checkout (harness revision drift)." >&2
  echo "  Try: git -C $checkout apply --3way $patch" >&2
  echo "  Or hand-apply the edits documented in README.md#host-instrumentation." >&2
  exit 1
fi
git -C "$checkout" apply "$patch"
echo "instrumentation applied to $checkout"
echo "rebuild the web client so the changed ui-conversation bundle is served:"
echo "  (cd $checkout && pnpm run build)"
