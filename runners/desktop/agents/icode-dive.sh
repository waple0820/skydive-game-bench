# icode-dive (commit 66710af), its turn-based mode with the DeepSeek preset. Approvals are off; the limits on actions, time and
# steps are raised to cover the whole test (steps: defaultMaxSteps in internal/agent/session.go, before it is built).
# "stale" is its own switch: by default it refuses every action when anything on screen has moved since its last look, so nothing in a running game, or on the moving start page, can be clicked.
export ICODE_DIVE_DEEPSEEK_API_KEY=$OPENAI_API_KEY
exec python3 "$(dirname "$0")/icode_say.py" "$AGENTS/icode-dive/dive" --bridge linux --policy auto --max-actions 1000000 --max-duration 0 --disable-features stale \
  --agent-provider deepseek --deepseek-base-url "$OPENAI_BASE_URL" --deepseek-model "$MODEL" --deepseek-reasoning-effort "${EFFORT:-low}" --data-dir "$HOME/dive"
