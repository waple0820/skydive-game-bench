#!/usr/bin/env bash
# One agent, one virtual desktop, the whole of Skydive Game Bench.
#   runners/desktop/run.sh <agent> <screen number> [minutes]
# runners/desktop/agents/<agent>.sh is started with DISPLAY, TASK, MODEL, OPENAI_BASE_URL and OPENAI_API_KEY set and must hand TASK to the agent.
# FROM=51 opens the test at that game, GAMES="games 51 to 65" says so in the task, and SEED=2 gives other openings for a trial. CHROME_FLAGS are passed to the browser, for example to use the graphics card.
# The agent is started again whenever it stops, until its first test has ended (see serve.py), the time is over,
# or it has stopped within 15 seconds MAXFAILS times in a row (25 unless set).
set -u; : "${OPENAI_API_KEY:?}" "${OPENAI_BASE_URL:?}" "${AGENTS:?the folder the agents are installed in}"; export MODEL=${MODEL:-gpt-6-luna}
agent=$1 n=$2 minutes=${3:-240}
here=$(cd "$(dirname "$0")" && pwd); out=${OUT:-out/$agent}; mkdir -p "$out"; out=$(cd "$out" && pwd)
export DISPLAY=:$n XDG_SESSION_TYPE=x11 LANG=en_US.UTF-8 LANGUAGE=en HOME=${AGENT_HOME:-$out/home}; unset WAYLAND_DISPLAY; mkdir -p "$HOME"
[ -n "${TASK:-}" ] || TASK='The browser page on screen is Skydive Game Bench, a test you are taking. Read the instructions on the page, click Start test, then play '"${GAMES:-all 65 games}"' in real time yourself, one after another. The rules of each game are at the top of the page. Keep acting: the games do not wait for you. When the last game is over, type "'${NAME:-$agent}'" as the model name and click Submit result. The task is complete only when the page says the result was submitted.'
export TASK
trap 'kill $(jobs -p) 2>/dev/null' EXIT
python3 "$here/relay.py" --port $((9000 + n)) --log "$out/model.jsonl" &
export OPENAI_BASE_URL=http://127.0.0.1:$((9000 + n))/v1 OPENAI_API_KEY=placeholder
Xvfb ":$n" -screen 0 1280x800x24 -nolisten tcp >"$out/xvfb.log" 2>&1 & sleep 1
openbox >"$out/openbox.log" 2>&1 &
python3 "$here/serve.py" --port $((8000 + n)) --out "$out" ${SEED:+--seed "$SEED"} & sleep 1
"${CHROME:-chromium}" ${CHROME_FLAGS:-} --kiosk --window-size=1280,800 --window-position=0,0 --no-first-run --no-default-browser-check --lang=en-US --disable-features=Translate --disable-infobars --password-store=basic --user-data-dir="$out/chrome" "http://127.0.0.1:$((8000 + n))/${FROM:+?from=$FROM}" >"$out/chrome.log" 2>&1 & sleep 8
[ -n "${NOVIDEO:-}" ] || ffmpeg -nostdin -loglevel error -f x11grab -framerate 15 -video_size 1280x800 -i ":$n" -c:v libx264 -preset ultrafast -crf 30 -pix_fmt yuv420p "$out/screen.mkv" &
end=$((SECONDS + minutes * 60)); fails=0; over(){ [ -s "$out/record.json" ] || { [ -s "$out/first.json" ] && [ $(($(date +%s) - $(stat -c %Y "$out/first.json"))) -gt 90 ]; }; }  # 90 s to submit
while [ $SECONDS -lt $end ] && ! over && [ $fails -lt "${MAXFAILS:-25}" ]; do
  began=$SECONDS; echo "$(date +%T) start" >>"$out/agent.log"
  timeout -k 5 $((end - SECONDS)) bash "$here/agents/$agent.sh" >>"$out/agent.log" 2>&1 & job=$!
  while kill -0 $job 2>/dev/null; do sleep 2; if over; then sleep 8; kill $job; fi; done
  wait $job; echo "$(date +%T) exit $?" >>"$out/agent.log"
  if [ $((SECONDS - began)) -lt 15 ]; then fails=$((fails + 1)); sleep 3; else fails=0; fi
done
sleep 3; import -window root "$out/end.png" 2>/dev/null
[ -s "$out/first.json" ] && echo "finished" || echo "not finished"
