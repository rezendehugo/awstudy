# EC2 t3.micro deployment

This profile is for a private or small-user study server. It runs the compiled
UI and Node API in `core` mode, keeps SQLite on the instance, and disables
Python algorithm labs. A t3.micro has 1 GiB RAM; enable a 1 GiB swap file on a
new host and keep the security group limited to your VPN or trusted IPs.

## Build the release locally

```sh
npm ci
npm run build
tar --exclude=node_modules --exclude=.venv --exclude=data \
  -czf aws-study-lab.tgz package.json package-lock.json dist server shared vendor deploy
```

Copy the archive to the instance, then install Node.js 24 from your approved
distribution. Do not copy development `node_modules` or the private EPUBs.

## Install on Ubuntu

```sh
sudo useradd --system --home /opt/aws-study-lab --shell /usr/sbin/nologin aws-study-lab
sudo mkdir -p /opt/aws-study-lab/current /var/lib/aws-study-lab /etc/aws-study-lab
sudo tar -xzf aws-study-lab.tgz -C /opt/aws-study-lab/current
cd /opt/aws-study-lab/current && sudo npm ci --omit=dev
sudo cp deploy/aws-study-lab.service /etc/systemd/system/aws-study-lab.service
sudo cp deploy/aws-study-lab.t3micro.env.example /etc/aws-study-lab/aws-study-lab.env
sudo chown -R aws-study-lab:aws-study-lab /opt/aws-study-lab /var/lib/aws-study-lab
sudo systemctl daemon-reload
sudo systemctl enable --now aws-study-lab
```

Open TCP 4173 only to your Tailscale/VPN CIDR or trusted address. Verify:

```sh
curl http://127.0.0.1:4173/health
sudo journalctl -u aws-study-lab -f
```

For public access, put Caddy or Nginx in front for HTTPS and leave Node bound
to `127.0.0.1` instead of exposing port 4173. Never expose SQLite or the
`/var/lib/aws-study-lab` directory.

## Backups and updates

Run `npm run db:maintain` during a maintenance window and copy the generated
backup to a private S3 bucket. For an update, unpack a new release into a
versioned directory, point `current` at it, then run `systemctl restart
aws-study-lab`. Keep the previous release for rollback.
