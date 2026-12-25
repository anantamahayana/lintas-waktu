#!/usr/bin/env bash
# Open SSH on port 2222 as well as 22 (IDCloudHost's network blocks inbound 22; 80/443 pass).
# Run once on the VPS console:  curl -fsSL https://raw.githubusercontent.com/anantamahayana/lintas-waktu/main/deploy/vps/ssh-2222.sh | sudo bash
set -euo pipefail
mkdir -p /etc/systemd/system/ssh.socket.d
printf '[Socket]\nListenStream=\nListenStream=22\nListenStream=2222\n' > /etc/systemd/system/ssh.socket.d/port.conf
systemctl daemon-reload
systemctl enable ssh.socket >/dev/null 2>&1 || true
systemctl restart ssh.socket || systemctl restart ssh
ufw allow 2222/tcp >/dev/null
echo
echo "== SSH mendengarkan di: =="
ss -tlnp | grep -E ':(22|2222)\b' || true
echo
echo "Selesai. Tes dari laptop:  ssh -p 2222 lw@103.217.144.86"
