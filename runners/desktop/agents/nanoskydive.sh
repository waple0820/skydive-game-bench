# NanoSkydive v0.1.0. Both roles use the same model; the per-task limits are raised to cover the whole test.
cd "$AGENTS/nano" || exit 1
export NANOSKYDIVE_X=1 NANOSKYDIVE_BASE_URL=$OPENAI_BASE_URL NANOSKYDIVE_API_KEY=$OPENAI_API_KEY
exec .venv/bin/python nano.py --live --instruct "$MODEL" --decide "$MODEL" --max-steps 100000 --max-seconds 36000 --max-cost 1000 --out "$HOME/runs" "$TASK"
