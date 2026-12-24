# MiniSkydive v0.2.0, its own Linux brain and executor. Speech stays off, and so does its shell tool, which could read the page's code.
cd "$AGENTS/mini" || exit 1
case $MODEL in deepseek*) dialect=deepseek;; *) dialect=qwen4;; esac  # how thinking is switched off
port=$((8700 + ${DISPLAY#:}))
sed -e 's/^allow_slow_bash = .*/allow_slow_bash = false/' -e 's/^max_steps_per_task = .*/max_steps_per_task = 100000/' -e "s#^runs_dir = .*#runs_dir = \"$HOME/runs\"#" config.toml >"$HOME/config.toml"
export SKYDIVE_API_BASE_URL=$OPENAI_BASE_URL SKYDIVE_MODEL=$MODEL SKYDIVE_API_TOKEN=$OPENAI_API_KEY SKYDIVE_ASR_MODE=mock
.venv/bin/python -m skydive_agent.cli serve --config "$HOME/config.toml" --dialect $dialect --target linux --live --host 127.0.0.1 --port $port & brain=$!
trap 'kill $brain 2>/dev/null' EXIT; trap 'exit 1' TERM INT
.venv/bin/python "$(dirname "$0")/miniskydive_say.py" $port
