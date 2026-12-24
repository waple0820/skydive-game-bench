# opensky v0.9.11, its own command line. See opensky.js.
export OPENSKY_CUSTOM_BASE_URL=$OPENAI_BASE_URL OPENSKY_CUSTOM_API_KEY=$OPENAI_API_KEY
exec node "$(dirname "$0")/opensky.js" --provider custom --model "$MODEL" "$TASK"
