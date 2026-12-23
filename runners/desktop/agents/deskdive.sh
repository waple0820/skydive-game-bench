# DeskDive v0.4.2, text-only session. Default modes. Its limit of one minute per turn is raised.
cat >"$HOME/deskdive.toml" <<TOML
version = 1
[providers.hub]
kind = "openai-compat"
endpoint = "$OPENAI_BASE_URL"
api_key_env = "OPENAI_API_KEY"
model = "$MODEL"
reasoning_effort = "none"
[routing]
speech = "disabled"
brain = "hub"
decide = "local"
motor = "direct"
verify = "os"
[control]
model_timeout_secs = 3600
TOML
exec "$AGENTS/deskdive/deskdive" run --config "$HOME/deskdive.toml" --text-only --headless --session x11 --json --prompt "$TASK"
