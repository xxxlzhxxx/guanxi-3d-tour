#!/usr/bin/env bash
# Linux / systemd. Keep the distribution independent of the machine's Caddy service.
set -euo pipefail
umask 022
cd "$(dirname "$0")/.."
root=/opt/guanxi-3d-tour
name=guanxi-3d-tour.service
unit=/etc/systemd/system/$name
url=http://127.0.0.1:18953
fail() { printf '%s\n' "$*" >&2; exit 1; }
[[ $EUID == 0 && $(uname) == Linux ]] || fail 'Run with sudo on Linux.'
for tool in caddy systemctl curl flock; do command -v "$tool" >/dev/null || fail "Missing $tool"; done
caddy=$(command -v caddy)
[[ $caddy == /* && $caddy != *" "* ]] || fail 'Caddy needs an absolute executable path without spaces.'
[[ ! -L $root ]] || fail 'Unexpected installation symlink.'
if [[ -e $unit ]]; then
    grep -Fxq '# Managed by guanxi-3d-tour' "$unit" || fail 'Unit name already in use.'
elif curl --max-time 3 -s -o /dev/null "$url/"; then
    fail 'Loopback port 18953 is occupied.'
fi
install -d -m 755 "$root/releases"
exec 9>"$root/.lock"
flock -n 9 || fail 'Another deployment is running.'
old=$(readlink "$root/current" || true)
switch_release() {
    ln -s "$1" "$root/.link-$$"
    mv -Tf "$root/.link-$$" "$root/$2"
}
case "${1:-install}" in
    install)
        [[ -f public/tour/index.html && -f public/a3/index.html && -f public/tour/seating.mjs ]] || fail 'Missing public assets.'
        [[ ! -L public && -z $(find public -mindepth 1 \( -name '.*' -o -type l \) -print -quit) ]] || fail 'Use a clean release archive.'
        "$caddy" validate --config deploy/Caddyfile --adapter caddyfile
        next=$(mktemp -d "$root/releases/$(date -u +%Y%m%dT%H%M%S)-XXXXXX")
        cp -R public "$next/"
        install -m 644 deploy/Caddyfile "$next/Caddyfile"
        chmod -R u=rwX,go=rX "$next"
        ;;
    --rollback)
        next=$(readlink "$root/previous") || fail 'No previous deployment.'
        [[ $next == "$root"/releases/* && -f $next/Caddyfile ]] || fail 'Invalid previous deployment.'
        ;;
    *) fail 'Usage: bash deploy/install.sh [--rollback]' ;;
esac
cat >"$unit" <<EOF
# Managed by guanxi-3d-tour
[Unit]
Description=Guanxi 3D static tour
After=network.target
[Service]
Type=simple
DynamicUser=yes
StateDirectory=guanxi-3d-tour
Environment=HOME=/var/lib/guanxi-3d-tour
ExecStart=$caddy run --config $root/current/Caddyfile --adapter caddyfile
Restart=on-failure
NoNewPrivileges=true
PrivateTmp=true
ProtectHome=true
ProtectSystem=strict
[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable "$name"
switch_release "$next" current
verify_release() {
    local path
    for path in index.html tour/index.html a3/index.html tour/seating.mjs a3/room.bin; do
        curl -fsS --max-time 30 "$url/$path" | cmp -s - "$next/public/$path" || return 1
    done
    curl -fsSI "$url/tour/seating.mjs" | grep -i '^Content-Type: text/javascript' >/dev/null
}
if systemctl restart "$name"; then
    for i in {1..12}; do
        sleep 1
        if systemctl is-active --quiet "$name" && verify_release; then
            if [[ -n $old && $old != "$next" ]]; then switch_release "$old" previous; fi
            echo "Verified $url/tour/ from $next"
            exit 0
        fi
    done
fi
if [[ -n $old ]]; then
    switch_release "$old" current
    systemctl restart "$name"
else
    systemctl disable --now "$name"
fi
fail 'Deployment check failed. Inspect the dedicated unit journal.'
