# NVIDIA NOCA (commit 0807956): its agent and its computer service. The browser and terminal services are not started, and a plan
# may only have computer steps: the terminal role runs commands beside the agent, where it could read the page's code.
cd "$AGENTS/noca" || exit 1
sed -i 's/^Profile = Literal\[.*/Profile = Literal["computer_use"]/' agent/src/noca_agent/executor.py
port=$((8400 + ${DISPLAY#:})) c=$HOME/noca; mkdir -p "$c"; umask 077
[ -s "$c/cert.pem" ] || openssl req -x509 -newkey rsa:3072 -noenc -sha256 -days 30 -keyout "$c/key.pem" -out "$c/cert.pem" -subj /CN=localhost \
  -addext subjectAltName=DNS:localhost,IP:127.0.0.1 -addext basicConstraints=critical,CA:FALSE -addext extendedKeyUsage=serverAuth 2>/dev/null
[ -s "$c/token" ] || openssl rand -hex 32 >"$c/token"
cat >"$c/agent.toml" <<TOML
state_dir = "$c/state"
[models.default]
model = "$MODEL"
base_url = "$OPENAI_BASE_URL"
reasoning_effort = "${EFFORT:-low}"
[services]
computer_use_url = "https://127.0.0.1:$port"
browser_url = "https://127.0.0.1:1"
terminal_use_url = "https://127.0.0.1:1"
ca_file = "$c/cert.pem"
[limits]
max_steps = 100000
max_substeps = 100000
TOML
(cd controllers && NOCA_SERVICE_AUTH_TOKEN_FILE=$c/token NOCA_SERVICE_TLS_CERT_FILE=$c/cert.pem NOCA_SERVICE_TLS_KEY_FILE=$c/key.pem NOCA_SERVICE_AUTH_PUBLIC_DOCS=false \
  COMPUTER_INTERACTION_HOST=127.0.0.1 COMPUTER_INTERACTION_PORT=$port PYTHONPATH=$PWD exec .venv/bin/python -m computer_controller.run_server >>"$c/controller.log" 2>&1) & service=$!
trap 'kill $service 2>/dev/null' EXIT; trap 'exit 1' TERM INT
for _ in $(seq 60); do curl -s -o /dev/null --cacert "$c/cert.pem" -H "Authorization: Bearer $(cat "$c/token")" "https://127.0.0.1:$port/health/ready" && break; sleep .5; done
export NOCA_AGENT_MODELS__DEFAULT__API_KEY=$OPENAI_API_KEY NOCA_AGENT_SERVICES__AUTH_TOKEN=$(cat "$c/token")
agent/.venv/bin/noca-agent --config "$c/agent.toml" run --task-id "t$(date +%s)" --mode sequential --approve-tools --query "$TASK" & wait $!
