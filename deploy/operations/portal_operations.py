"""Build and serve a bounded, sanitized diagnostics snapshot for one Keygen tenant."""

import argparse
from collections import Counter, deque
from datetime import datetime, timezone
import http.client
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import math
import os
from pathlib import Path
import re
import sqlite3
import subprocess
import tempfile
from threading import BoundedSemaphore
from time import time
from uuid import UUID

import request_audit

MAX_TAIL_BYTES = 8 * 1024 * 1024
WINDOW_SECONDS = 86400
MAX_SNAPSHOT_AGE = 180
OPERATIONS = {
    "/v1/challenges": "challenge",
    "/v1/leases": "lease",
    "/v1/asset-grants": "asset",
}
ACCESS = re.compile(
    rb'\[([^\]]+)\] "(GET|POST|PATCH|DELETE) ([^ "\\?]+)(?:\?[^ "\\]*)? HTTP/[0-9.]+" ([1-5][0-9]{2}) '
)
TOKEN = re.compile(r"Bearer [A-Za-z0-9._~+/=-]{1,1024}")
RESOURCE_ID = re.compile(r"[a-zA-Z0-9_-]{1,64}")
RELEASE_TAG = re.compile(r"[a-zA-Z0-9][a-zA-Z0-9._+-]{0,63}")
SNAPSHOT = Path("/var/lib/sahanaz-portal-operations/snapshot.json")
CONFIG = Path("/etc/sahanaz-portal-operations.json")


def timestamp(value):
    return datetime.fromtimestamp(value, timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def keygen_operation(method, route, account):
    if not route.startswith(account):
        return None
    suffix = route[len(account):]
    if method == "POST" and suffix == "/licenses/actions/validate-key":
        return "validate"
    if method == "POST" and suffix == "/machines":
        return "activation"
    if method == "DELETE" and re.fullmatch(r"/machines/[^/]+", suffix):
        return "deactivation"
    if re.match(r"/(?:releases|artifacts)(?:/|$)", suffix):
        return "release"
    if re.match(r"/webhook-(?:endpoints|events)(?:/|$)", suffix):
        return "webhook"
    return None


def access_item(line, account):
    match = ACCESS.search(line)
    if not match:
        return None
    when, method, path, status = match.groups()
    route = path.decode("ascii")
    operation = keygen_operation(method.decode("ascii"), route, account)
    if operation:
        when = datetime.strptime(when.decode("ascii"), "%d/%b/%Y:%H:%M:%S %z").timestamp()
        return when, "Keygen API", operation, int(status), None


def bridge_item(line, backends):
    event = json.loads(line)
    operation = OPERATIONS.get(event["route"])
    if not operation:
        return None
    upstream = event.get("upstream", "").split(", ")[-1]
    source = backends.get(upstream, "Bridge 入口")
    elapsed = float(event["seconds"])
    code = int(event["status"])
    if not 100 <= code <= 599 or not math.isfinite(elapsed) or not 0 <= elapsed <= 600:
        return None
    return float(event["ts"]), source, operation, code, round(elapsed * 1000)


def collect_logs(config, now):
    counts = Counter()
    errors = Counter()
    requests = []
    sources = []
    account = "/v1/accounts/" + config["tenant"]
    logs = (
        ("Keygen API", config["accessLog"], lambda line: access_item(line, account)),
        ("Bridge", config["bridgeLog"], lambda line: bridge_item(line, config["backends"])),
    )
    for label, path, parse in logs:
        available = False
        limited = False
        recent = deque(maxlen=120)
        activations = deque(maxlen=60)
        try:
            with Path(path).open("rb") as log:
                end = log.seek(0, os.SEEK_END)
                offset = max(0, end - MAX_TAIL_BYTES)
                log.seek(offset)
                if offset:
                    log.readline(MAX_TAIL_BYTES)
                lines = log.read(max(0, end - log.tell())).split(b"\n")[:-1]
            available = True
            limited = offset > 0
        except OSError:
            lines = []
        for line in lines:
            try:
                item = parse(line)
                if item is None or not now - WINDOW_SECONDS <= item[0] <= now + 10:
                    continue
            except (UnicodeError, ValueError, TypeError, AttributeError, KeyError, OverflowError):
                continue
            _, _, operation, code, _ = item
            counts[operation] += 1
            errors[operation] += code >= 400
            recent.append(item)
            if operation in {"activation", "deactivation"}:
                activations.append(item)
        requests.extend(recent)
        # Keep sparse device events visible even during high-volume validation traffic.
        requests.extend(item for item in activations if item not in recent)
        sources.append({"label": label, "available": available, "limited": limited})
    events = [
        {"at": timestamp(at), "source": source, "operation": operation, "status": status, "durationMs": elapsed}
        for at, source, operation, status, elapsed in sorted(requests, reverse=True, key=lambda item: item[0])
    ]
    return sources, events, [
        {"operation": operation, "total": count, "errors": errors[operation]}
        for operation, count in sorted(counts.items())
    ]


def service_states(services):
    fields = ("Id", "LoadState", "ActiveState", "SubState", "Result", "ExecMainExitTimestampMonotonic")
    try:
        result = subprocess.run(
            ["/usr/bin/systemctl", "show", "--no-pager", "-p", ",".join(fields),
             "--", *(service["unit"] for service in services)],
            check=False, capture_output=True, text=True, timeout=5,
        )
        records = [dict(line.split("=", 1) for line in block.splitlines() if "=" in line)
                   for block in result.stdout.strip().split("\n\n")]
        units = {entry.get("Id"): entry for entry in records}
    except (OSError, subprocess.TimeoutExpired):
        units = {}
    for service in services:
        unit = units.get(service["unit"], {})
        state = "unknown"
        if unit.get("LoadState") == "loaded":
            active = unit.get("ActiveState")
            if active == "active":
                state = "ready" if service.get("scheduled") else "online"
            elif active == "inactive" and service.get("scheduled") and unit.get("Result") == "success" and int(unit.get("ExecMainExitTimestampMonotonic") or 0) > 0:
                state = "ready"
            elif active in {"inactive", "failed"}:
                state = "offline"
        yield {**{k: service[k] for k in ("id", "label", "group")}, "state": state}


def observed_release(path, now):
    try:
        with Path(path).open("rb") as stream:
            payload = stream.read(MAX_TAIL_BYTES + 1)
        if len(payload) > MAX_TAIL_BYTES:
            return None
        data = json.loads(payload)
        tag, when = data["tag"], data["read_unix"]
        if RELEASE_TAG.fullmatch(tag) and 0 < when <= now + 10:
            return {"tag": tag, "observedAt": timestamp(when)}
    except (OSError, ValueError, TypeError, KeyError, OverflowError):
        pass
    return None



# Read business records separately. Ingress logs carry no shared event identifier.
KEYGEN_HISTORY = '''
SELECT json_build_object(
    'database', json_build_object(
        'connections', (SELECT numbackends FROM pg_stat_database WHERE datname = current_database()),
        'bytes', pg_database_size(current_database())
    ),
    'products', COALESCE((
        SELECT json_agg(p) FROM (
            SELECT id, name, code,
                   COALESCE(metadata->>'portalBridgeManaged', 'false') = 'true' AS managed,
                   (SELECT count(*) FROM licenses WHERE product_id = products.id AND account_id = :'tenant'::uuid) AS licenses
            FROM products WHERE account_id = :'tenant'::uuid
            ORDER BY name, id LIMIT 250
        ) p
    ), '[]'::json),
    'events', COALESCE((
        SELECT json_agg(m) FROM (
            SELECT 'activation' AS operation, id, extract(epoch FROM created_at)::bigint AS "issuedAt",
                   license_id AS "licenseId", id AS "machineId"
            FROM machines
            WHERE account_id = :'tenant'::uuid AND created_at >= to_timestamp(:'since'::bigint)
            ORDER BY created_at DESC LIMIT :'history_limit'::integer
        ) m
    ), '[]'::json)
);
'''
BRIDGE_HISTORY = '''
SELECT json_build_object(
    'database', json_build_object(
        'connections', (SELECT numbackends FROM pg_stat_database WHERE datname = current_database()),
        'bytes', pg_database_size(current_database())
    ),
    'products', COALESCE((
        SELECT json_object_agg(p.id, json_build_object(
            'defaultCoreAssets', (
                SELECT count(*) FROM slc_default_core_assets d
                JOIN slc_asset_keys a USING (product_id, asset_id, key_id)
                WHERE d.product_id = p.id AND a.disabled_unix IS NULL AND a.scoped_grants_enabled
            ),
            'licensesWithCore', (
                SELECT count(DISTINCT l.license_id) FROM slc_license_asset_entitlements l
                JOIN slc_default_core_assets d USING (product_id, asset_id, key_id)
                JOIN slc_asset_keys a USING (product_id, asset_id, key_id)
                WHERE l.product_id = p.id AND a.disabled_unix IS NULL AND a.scoped_grants_enabled
            )
        )) FROM unnest(string_to_array(:'products', ',')::uuid[]) p(id)
    ), '{}'::json),
    'events', COALESCE((
        SELECT json_agg(e ORDER BY e."issuedAt" DESC) FROM (
    (SELECT 'challenge' AS operation, id, issued_unix AS "issuedAt", license_id AS "licenseId",
            encode(sha256(device_public_key), 'hex') AS "deviceFingerprint", NULL::uuid AS "assetId"
     FROM slc_challenges WHERE product_id = ANY(string_to_array(:'products', ',')::uuid[])
       AND issued_unix >= :'since'::bigint
     ORDER BY issued_unix DESC, id DESC LIMIT :'history_limit'::integer)
    UNION ALL
    (SELECT 'lease', id, issued_unix, license_id, encode(device_key_hash, 'hex'), NULL::uuid
     FROM slc_leases WHERE product_id = ANY(string_to_array(:'products', ',')::uuid[])
       AND issued_unix >= :'since'::bigint
     ORDER BY issued_unix DESC, id DESC LIMIT :'history_limit'::integer)
    UNION ALL
    (SELECT 'asset', grant_id, issued_unix, license_id, encode(device_key_hash, 'hex'), asset_id
     FROM slc_asset_grant_ledger WHERE product_id = ANY(string_to_array(:'products', ',')::uuid[])
       AND issued_unix >= :'since'::bigint
     ORDER BY issued_unix DESC, grant_id DESC LIMIT :'history_limit'::integer)
        ) e
    ), '[]'::json)
);
'''
DEVICE_FINGERPRINT = re.compile(r"[a-f0-9]{64}")


def read_history(database, sql, **values):
    if not RESOURCE_ID.fullmatch(database):
        raise ValueError("Invalid history database")
    cmd = [
        "/usr/sbin/runuser", "-u", "postgres", "--", "/usr/bin/env",
        "PGOPTIONS=-c default_transaction_read_only=on -c statement_timeout=3000", "/usr/bin/psql", "-XAtq", "-w",
        "-h", "/var/run/postgresql", "--dbname=" + database, "-v", "ON_ERROR_STOP=1",
    ]
    for name, value in values.items():
        cmd.extend(["-v", f"{name}={value}"])
    result = subprocess.run(cmd, input=sql, capture_output=True, text=True, timeout=6, check=True)
    return json.loads(result.stdout)


def authorization_history(config, now):
    history = config.get("authorizationHistory")
    if not history:
        return None
    since = int(now - WINDOW_SECONDS)
    try:
        limit = 2000 if config.get("requestAudit") else 24
        keygen = read_history(history["keygenDatabase"], KEYGEN_HISTORY, tenant=config["tenant"],
                              since=since, history_limit=limit)
        products = ",".join(str(UUID(product["id"])) for product in keygen["products"])
        bridge = read_history(history["bridgeDatabase"], BRIDGE_HISTORY, products=products,
                              since=since, history_limit=limit)
        events = keygen["events"] + bridge["events"]
        if config.get("requestAudit"):
            try:
                request_audit.write_business(config["requestAudit"], events, now)
            except (OSError, sqlite3.Error, TypeError, ValueError):
                pass
        result = []
        operation_counts = Counter()
        for event in events:
            operation, when = event["operation"], event["issuedAt"]
            if operation not in {"activation", "challenge", "lease", "asset"} or not since <= when <= now + 10:
                continue
            if operation_counts[operation] >= 24:
                continue
            operation_counts[operation] += 1
            row = {"at": timestamp(when), "operation": operation, "licenseId": str(UUID(event["licenseId"]))}
            for key in ("machineId", "assetId"):
                if event.get(key):
                    row[key] = str(UUID(event[key]))
            fingerprint = event.get("deviceFingerprint")
            if fingerprint and DEVICE_FINGERPRINT.fullmatch(fingerprint):
                row["deviceFingerprint"] = fingerprint
            result.append(row)
        return {
            "authorizationEvents": sorted(result, key=lambda row: row["at"], reverse=True),
            "bridgeProducts": [
                {**product, **bridge["products"].get(product["id"], {})}
                for product in keygen["products"]
            ],
            "postgres": [
                {"name": name, **snapshot["database"]} for name, snapshot in (
                    ("Keygen", keygen), ("Bridge", bridge),
                )
            ],
            "bridgeIngress": history.get("ingress", []),
        }
    except (OSError, subprocess.SubprocessError, ValueError, TypeError, KeyError):
        return None


def collect(config):
    now = time()
    services = list(service_states(config["services"]))
    sources, requests, counts = collect_logs(config, now)
    data = {
        "sampledAt": timestamp(now), "services": services, "sources": sources,
        "counts": counts, "requests": requests, "release": observed_release(config["releaseObservation"], now),
    }
    if "authorizationHistory" in config:
        overview = authorization_history(config, now)
        if overview is None:
            data["authorizationEvents"] = None
        else:
            data.update(overview)
    fd, path = tempfile.mkstemp(dir=SNAPSHOT.parent, prefix=".snapshot.")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as stream:
            json.dump(data, stream, ensure_ascii=False)
            os.fchmod(stream.fileno(), 0o640)
        os.replace(path, SNAPSHOT)
    finally:
        Path(path).unlink(missing_ok=True)


def check_token(config, token):
    if not token or not TOKEN.fullmatch(token):
        return 401
    upstream = http.client.HTTPConnection("127.0.0.1", config["keygenPort"], timeout=3)
    try:
        upstream.request(
            "GET", "/v1/accounts/" + config["tenant"] + "/me",
            headers={"Host": config["keygenHost"], "X-Forwarded-Proto": "https",
                     "Authorization": token, "Accept": "application/vnd.api+json",
                     "Keygen-Version": config["keygenVersion"]},
        )
        with upstream.getresponse() as response:
            if response.status in {401, 403}:
                return response.status
            if response.status != 200:
                return 503
            resource = json.loads(response.read(128 * 1024))["data"]
            if resource["type"] == "users" and resource["attributes"]["role"] == "admin":
                return 200
            return 403
    except (ValueError, TypeError, KeyError, OSError, http.client.HTTPException):
        return 503
    finally:
        upstream.close()


class OperationsServer(ThreadingHTTPServer):
    daemon_threads = True
    slots = BoundedSemaphore(8)

    def process_request(self, request, address):
        if not self.slots.acquire(blocking=False):
            self.shutdown_request(request)
            return
        try:
            super().process_request(request, address)
        except Exception:
            self.slots.release()
            raise

    def process_request_thread(self, request, address):
        try:
            super().process_request_thread(request, address)
        finally:
            self.slots.release()


class Handler(BaseHTTPRequestHandler):
    def setup(self):
        self.request.settimeout(5)
        super().setup()

    def log_message(self, *_args):
        pass

    def authorized(self):
        tokens = self.headers.get_all("Authorization") or []
        status = check_token(self.server.config, tokens[0] if len(tokens) == 1 else None)
        if status != 200:
            self.reply(status)
        return status == 200

    def json_reply(self, data):
        self.reply(200, json.dumps(data, ensure_ascii=False).encode())

    def do_POST(self):
        if self.path not in {"/_portal/request-audit/query", "/_portal/request-audit/export"}:
            self.reply(404)
            return
        if not self.authorized():
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 1 <= length <= 4096:
                raise ValueError("Invalid query size")
            value = json.loads(self.rfile.read(length))
            monitor = self.server.config["requestAudit"]
            with request_audit.closing(request_audit.connection(monitor)) as db:
                if self.path.endswith("/query"):
                    self.json_reply(request_audit.query(db, value))
                else:
                    rows = request_audit.query(db, value, export=True)
                    self.send_response(200)
                    self.send_header("Content-Type", "application/json")
                    self.send_header("Content-Disposition", "attachment; filename=portal-requests.json")
                    self.send_header("Cache-Control", "private, no-store")
                    self.send_header("X-Content-Type-Options", "nosniff")
                    self.end_headers()
                    self.wfile.write(b"[")
                    for index, row in enumerate(rows):
                        data = json.dumps(request_audit.row_json(row), ensure_ascii=False).encode()
                        self.wfile.write((b"," if index else b"") + data)
                    self.wfile.write(b"]")
        except (ValueError, AttributeError, TypeError, IndexError):
            self.reply(400)
        except (OSError, sqlite3.Error, KeyError):
            self.reply(503)

    def reply(self, status, payload=b"{}"):
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "private, no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def do_GET(self):
        if self.path == "/_portal/request-audit/stats":
            if self.authorized():
                try:
                    with request_audit.closing(request_audit.connection(self.server.config["requestAudit"])) as db:
                        self.json_reply(request_audit.stats(db))
                except (OSError, sqlite3.Error, KeyError):
                    self.reply(503)
            return
        if self.path != "/_portal/operations":
            self.reply(404)
            return
        if not self.authorized():
            return
        try:
            with SNAPSHOT.open("rb") as stream:
                if time() - os.fstat(stream.fileno()).st_mtime > MAX_SNAPSHOT_AGE:
                    self.reply(503)
                    return
                payload = stream.read(256 * 1024 + 1)
            if not payload or len(payload) > 256 * 1024:
                self.reply(503)
                return
        except OSError:
            self.reply(503)
            return
        self.reply(200, payload)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("command", choices=["collect", "collect-audit", "serve"])
    parser.add_argument("--config", type=Path, default=CONFIG)
    args = parser.parse_args()
    config = json.loads(args.config.read_text(encoding="utf-8"))
    config["tenant"] = str(UUID(config["tenant"]))
    if args.command == "collect":
        collect(config)
    elif args.command == "collect-audit":
        request_audit.collect(config["tenant"], config["requestAudit"])
    else:
        with OperationsServer(("127.0.0.1", config["listenPort"]), Handler) as server:
            server.config = config
            server.serve_forever()


if __name__ == "__main__":
    main()
