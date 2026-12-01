# EC2 t3.micro deployment

This profile runs the guest study server and compiled UI in `core` mode behind
a TLS proxy. SQLite stays on the instance and Python algorithm labs are
disabled. A t3.micro has 1 GiB RAM. Allow for swap when sizing the host.

## Build the release locally

```sh
npm ci
npm run build
tar --exclude=node_modules --exclude=.venv --exclude=data \
  -czf aws-study-lab.tgz package.json package-lock.json dist server shared vendor deploy \
  scripts/maintain-db.mjs
```

Copy the archive to the instance, then install Node.js 24 from your approved
distribution. Keep development dependencies and private EPUBs out of the
release.

## Install on Ubuntu

```sh
sudo useradd --system --home /opt/aws-study-lab --shell /usr/sbin/nologin aws-study-lab
sudo mkdir -p /opt/aws-study-lab/current /var/lib/aws-study-lab /etc/aws-study-lab
sudo tar -xzf aws-study-lab.tgz -C /opt/aws-study-lab/current
cd /opt/aws-study-lab/current && sudo npm ci --omit=dev
sudo cp deploy/aws-study-lab.service /etc/systemd/system/aws-study-lab.service
sudo cp deploy/aws-study-lab.t3micro.env.example /etc/aws-study-lab/aws-study-lab.env
sudo chown -R aws-study-lab:aws-study-lab /opt/aws-study-lab /var/lib/aws-study-lab
sudoedit /etc/aws-study-lab/aws-study-lab.env
```

Before starting the service, replace the example `APP_ORIGIN` with the public
HTTPS origin served by the proxy, with no path or trailing slash. Keep
`APP_MODE=production`, `BILLING_ENABLED=false`, and `HOST=127.0.0.1`.
Configure the TLS proxy to forward traffic to `http://127.0.0.1:4173` and set
`X-Forwarded-For` to the client address observed by the proxy. Allow public
traffic to the TLS listener. Keep TCP 4173 and the SQLite directory private.

```sh
sudo systemctl daemon-reload
sudo systemctl enable --now aws-study-lab
curl --fail --retry 5 --retry-connrefused http://127.0.0.1:4173/health
sudo journalctl -u aws-study-lab -n 50
```

Request `/health` through the configured HTTPS origin as well. Once the
process finishes startup, the endpoint returns HTTP 200 and
`{"status":"ok"}`. A `HEAD` request returns the same status with an empty
body.

## Back up SQLite

Use a maintenance window. Stop the service and close other connections to the
database before checkpointing. The example uses the default deployment path.

```sh
sudo systemctl stop aws-study-lab && (
  backup_status=0
  sudo -u aws-study-lab env AIF_DB_PATH=/var/lib/aws-study-lab/aif-study.db \
    /usr/bin/node /opt/aws-study-lab/current/scripts/maintain-db.mjs || backup_status=$?
  sudo systemctl start aws-study-lab &&
    curl --fail --retry 5 --retry-connrefused http://127.0.0.1:4173/health &&
    test "$backup_status" -eq 0
)
```

Use the deployed `AIF_DB_PATH` if it differs. The script truncates the WAL,
creates a standalone SQLite backup, and verifies its integrity and study
attempts schema before printing the backup path. A missing database, a
blocked checkpoint, or a verification failure exits with an error. Confirm
health after restarting, then store the verified backup in private backup
storage.

## Verify an isolated restore

Set `backup` to the completed file path printed by maintenance and run the
restore check using a separate directory.

```sh
backup=/var/lib/aws-study-lab/aif-study.db.TIMESTAMP.backup
restore_dir=$(sudo -u aws-study-lab mktemp -d /var/lib/aws-study-lab/restore-check.XXXXXXXX)
sudo -u aws-study-lab cp -- "$backup" "$restore_dir/aif-study.db"
sudo -u aws-study-lab /usr/bin/node --input-type=module - "$restore_dir/aif-study.db" <<'NODE'
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";

const db = new DatabaseSync(process.argv[2], { readOnly: true });
try {
  const check = db.prepare("PRAGMA integrity_check").all();
  assert.equal(check.length, 1);
  assert.equal(check[0]?.integrity_check, "ok");
  const attempts = db.prepare("SELECT count(*) AS count FROM attempts").get().count;
  console.log(JSON.stringify({ integrity: "ok", attempts }));
} finally {
  db.close();
}
NODE
```

Record the backup path, date, and result. Remove the isolated copy after the
check.

## Update

Unpack a new release into a versioned directory, point `current` at it, then
restart `aws-study-lab`. Check `/health` through the TLS proxy and keep the
previous release for rollback.
