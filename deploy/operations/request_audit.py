"""Ingest sanitized Nginx request events and serve bounded, tenant-local queries."""

from contextlib import closing
from datetime import datetime, timedelta, timezone
from ipaddress import ip_address, ip_network
import json
import os
from pathlib import Path
import re
import sqlite3
from time import time
from uuid import UUID

DATABASE = Path("/var/lib/sahanaz-portal-operations/requests.sqlite3")
KEEP = 30 * 86400
CHINA = timezone(timedelta(hours=8))
HTTP_ID = re.compile(r"[a-f0-9]{32}")
FINGERPRINT = re.compile(r"[a-fA-F0-9]{64}")
ROUTE_PARTS = frozenset("""
accounts activations actions algorithms analytics apps artifacts assets assign auth
challenges channels check-in check-out components create deactivate delete dependencies
download engines entitlements environments event-logs events files fingerprints groups
health heartbeat keys leases licenses machines me metrics migrate packages permissions
platforms policies processes products refresh register releases renew request-logs reset
revoke roles rotate secrets sessions sign-in sign-out suspend tokens transfer unassign
unsubscribe unsuspend update usage users validate validate-key verify webhook-endpoints
webhook-events webhooks whoami mfa recovery-codes otp factors asset-grants
""".split())
SOURCES = {"keygen": "Keygen API", "primary": "Bridge 主入口", "backup": "Bridge 备用入口"}
FIELDS = ("ts", "requestId", "path", "method", "status", "durationMs", "source",
          "clientIp", "bridgeIp", "activation", "licenseId", "machineId")

SCHEMA = """
CREATE TABLE IF NOT EXISTS requests (
    ts REAL NOT NULL, requestId TEXT NOT NULL PRIMARY KEY, path TEXT NOT NULL,
    method TEXT NOT NULL, status INTEGER NOT NULL, durationMs INTEGER NOT NULL,
    source TEXT NOT NULL, clientIp TEXT, bridgeIp TEXT, activation INTEGER NOT NULL,
    licenseId TEXT, machineId TEXT
);
CREATE INDEX IF NOT EXISTS request_time ON requests(ts DESC, requestId DESC);
CREATE INDEX IF NOT EXISTS request_license ON requests(licenseId, ts DESC);
CREATE INDEX IF NOT EXISTS request_machine ON requests(machineId, ts DESC);
CREATE TABLE IF NOT EXISTS offsets (
    file TEXT NOT NULL, device TEXT NOT NULL, inode TEXT NOT NULL, position INTEGER NOT NULL,
    PRIMARY KEY(file, device, inode)
);
CREATE TABLE IF NOT EXISTS metadata (name TEXT PRIMARY KEY, value REAL NOT NULL);
CREATE TABLE IF NOT EXISTS business (
    ts INTEGER NOT NULL, operation TEXT NOT NULL, id TEXT NOT NULL, licenseId TEXT NOT NULL,
    machineId TEXT, deviceFingerprint TEXT, assetId TEXT,
    PRIMARY KEY(operation, id)
);
CREATE INDEX IF NOT EXISTS business_license ON business(licenseId, ts DESC);
CREATE INDEX IF NOT EXISTS business_machine ON business(machineId, ts DESC);
CREATE INDEX IF NOT EXISTS business_device ON business(deviceFingerprint, ts DESC);
CREATE INDEX IF NOT EXISTS business_time ON business(ts DESC);
"""


def uuid_text(value):
    try:
        return str(UUID(value))
    except (ValueError, AttributeError, TypeError):
        return None


def address(value):
    try:
        parsed = ip_address(value)
        return str(parsed.ipv4_mapped or parsed) if parsed.version == 6 else str(parsed)
    except ValueError:
        return None


def client_ip(event, trusted):
    current = address(event.get("remote"))
    peer = address(event.get("peer"))
    if peer and any(ip_address(peer) in network for network in trusted):
        return address(event.get("client")) or current
    return current


def upstream_ip(upstream):
    host, _, port = upstream.rsplit(",", 1)[-1].strip().rpartition(":")
    return address(host.strip("[]")) if port.isdigit() else None


def normalized_route(raw, account, tenant):
    if not isinstance(raw, str) or not raw.startswith("/v1/"):
        return None
    segments = raw.split("/")[2:]
    if segments[:1] == ["accounts"] and account != tenant:
        return None
    known_path = [part if part in ROUTE_PARTS else "{id}" for part in segments[:16]]
    return "/v1/" + "/".join(known_path)


def parse(event, config, trusted, now):
    ts = float(event["ts"])
    request_id = event["id"]
    transport = event.get("entry")
    raw = event["path"]
    path = normalized_route(raw, event.get("account"), config["tenant"])
    if not path or not now - KEEP <= ts <= now + 10 or not HTTP_ID.fullmatch(request_id):
        return None
    method = event["method"]
    status = int(event["status"])
    duration = float(event["seconds"])
    if not re.fullmatch(r"[A-Z]{1,16}", method) or not 100 <= status <= 599 or not 0 <= duration <= 3600:
        return None
    if transport not in ("api", "backup"):
        return None
    upstream = event.get("upstream", "")
    final = upstream.rsplit(",", 1)[-1].strip()
    source = "backup" if transport == "backup" or final in config.get("backupUpstreams", ()) else "primary"
    if transport == "api" and path not in {"/v1/challenges", "/v1/leases", "/v1/asset-grants"}:
        source = "keygen"
    license_id = uuid_text(event.get("license"))
    machine_id = uuid_text(event.get("machine"))
    activation = int(method == "POST" and path == "/v1/accounts/{id}/machines")
    return (ts, request_id, path, method, status, round(duration * 1000), source,
            client_ip(event, trusted), upstream_ip(upstream) if source != "keygen" else None,
            activation, license_id, machine_id)


def collect(tenant, monitor):
    config = {**monitor, "tenant": tenant}
    now = time()
    trusted = [ip_network(value) for value in monitor.get("trustedProxies", [])]
    path = Path(monitor["log"])
    database = Path(monitor.get("database", DATABASE))
    with closing(sqlite3.connect(database, timeout=3)) as db:
        database.chmod(0o640)
        db.executescript(SCHEMA)
        with db:
            db.execute("INSERT OR IGNORE INTO metadata VALUES ('since',?)", (now,))
            files = [candidate for candidate in (path.with_name(path.name + ".1"), path) if candidate.is_file()]
            if not files:
                raise OSError("Audit access log is unavailable")
            for candidate in files:
                ingest(db, candidate, path, config, trusted, now)
            db.execute("DELETE FROM requests WHERE ts < ?", (now - KEEP,))
            db.execute("DELETE FROM business WHERE ts < ?", (now - KEEP,))
            db.execute("INSERT OR REPLACE INTO metadata VALUES ('updated',?)", (now,))


def ingest(db, candidate, path, config, trusted, now):
    with candidate.open("rb") as stream:
        stat = os.fstat(stream.fileno())
        device, inode = str(stat.st_dev), str(stat.st_ino)
        prior = db.execute("SELECT position FROM offsets WHERE file=? AND device=? AND inode=?",
                           (str(path),device,inode)).fetchone()
        offset = prior[0] if prior and prior[0] <= stat.st_size else 0
        stream.seek(offset)
        bulk = stream.read(4 * 1024 * 1024)
        complete = bulk.rfind(b"\n") + 1
        if len(bulk) == 4 * 1024 * 1024 and not complete:
            complete = len(bulk)
        records = []
        for line in bulk[:complete].splitlines():
            try:
                record = parse(json.loads(line), config, trusted, now)
                if record:
                    records.append(record)
            except (ValueError, TypeError, KeyError, AttributeError, OverflowError):
                continue
        db.executemany("INSERT OR IGNORE INTO requests VALUES (?,?,?,?,?,?,?,?,?,?,?,?)", records)
        db.execute("INSERT OR REPLACE INTO offsets VALUES (?,?,?,?)",
                   (str(path),device,inode,offset+complete))


def iso(value):
    return datetime.fromtimestamp(value, timezone.utc).isoformat(timespec="milliseconds")


def connection(monitor):
    path = Path(monitor.get("database", DATABASE))
    db = sqlite3.connect(path.as_uri() + "?mode=ro", uri=True, timeout=3)
    db.row_factory = sqlite3.Row
    return db


def row_json(row):
    output = dict(row)
    output["at"] = iso(output.pop("ts"))
    output["source"] = SOURCES[output["source"]]
    output.pop("activation", None)
    return output


def write_business(monitor, rows, updated):
    path = Path(monitor.get("database", DATABASE))
    if not path.is_file():
        return
    clean = []
    for row in rows:
        operation = row.get("operation")
        uid = uuid_text(row.get("id"))
        license_id = uuid_text(row.get("licenseId"))
        if uid and license_id and operation in ("activation","challenge","lease","asset"):
            fingerprint = row.get("deviceFingerprint") or ""
            clean.append((int(row["issuedAt"]), operation, uid, license_id, uuid_text(row.get("machineId")),
                          fingerprint.lower() if FINGERPRINT.fullmatch(fingerprint) else None,
                          uuid_text(row.get("assetId"))))
    with closing(sqlite3.connect(path, timeout=3)) as db, db:
        db.executemany("INSERT OR IGNORE INTO business VALUES (?,?,?,?,?,?,?)", clean)
        db.execute("INSERT OR REPLACE INTO metadata VALUES ('business',?)",(updated,))


def business_results(db,value):
    identity = "licenseId" if value.get("licenseId") else "machineId" if value.get("machineId") else "deviceFingerprint"
    selected = value.get(identity)
    if not selected:
        return []
    match = uuid_text(selected) if identity != "deviceFingerprint" else (
        selected.lower() if FINGERPRINT.fullmatch(selected) else None)
    if not match:
        raise ValueError("Invalid identity")
    now = time()
    since = max(now - KEEP,float(value.get("since",now-86400)))
    rows = db.execute(f"""SELECT ts,operation,id,licenseId,machineId,deviceFingerprint,assetId
        FROM business WHERE {identity}=? AND ts >= ? AND ts <= ? ORDER BY ts DESC, id DESC LIMIT 100""",
        (match,since,min(now+10,float(value.get("until",now+10)))))
    return [{**{k:r[k] for k in r.keys() if k!="ts"}, "at":iso(r["ts"])} for r in rows]


def limits(value):
    if not isinstance(value, dict):
        raise ValueError("Invalid request")
    now = time()
    since = max(now - KEEP, float(value.get("since", now - 86400)))
    until = min(now + 10, float(value.get("until", now + 10)))
    filters = ["ts >= ?", "ts <= ?"]
    params = [since, until]
    for key in ("requestId", "clientIp", "bridgeIp", "licenseId", "machineId", "source", "status"):
        if key not in value or value[key] in ("", None):
            continue
        item = value[key]
        if key == "requestId":
            item = item.lower()
            valid = HTTP_ID.fullmatch(item)
        elif key in ("clientIp", "bridgeIp"):
            item = address(item)
            valid = item is not None
        elif key in ("licenseId", "machineId"):
            item = uuid_text(item)
            valid = item is not None
        elif key == "status":
            valid = type(item) is int and 100 <= item <= 599
        else:
            valid = item in SOURCES
        if not valid:
            raise ValueError("Invalid filter")
        filters.append(key + " = ?")
        params.append(item)
    if value.get("failures") is True:
        filters.append("status >= 400")
    if value.get("deviceFingerprint"):
        if not FINGERPRINT.fullmatch(value["deviceFingerprint"]):
            raise ValueError("Invalid device fingerprint")
        filters.append("0")
    return " AND ".join(filters), params


def query(db, value, export=False):
    where, params = limits(value)
    cursor = value.get("cursor")
    if cursor and not export:
        if not isinstance(cursor, list) or len(cursor) != 2 or not HTTP_ID.fullmatch(cursor[1]):
            raise ValueError("Invalid cursor")
        where += " AND (ts, requestId) < (?,?)"
        params += [float(cursor[0]), cursor[1]]
    suffix = "" if export else " LIMIT 101"
    rows = db.execute(f"SELECT * FROM requests WHERE {where} ORDER BY ts DESC, requestId DESC{suffix}", params)
    if export:
        return rows
    result = rows.fetchall()
    cursor = [result[99]["ts"], result[99]["requestId"]] if len(result)>100 else None
    return {"rows": [row_json(row) for row in result[:100]], "next":cursor,
            "business":business_results(db,value), **coverage(db)}


def coverage(db):
    metadata = dict(db.execute("SELECT name,value FROM metadata"))
    return {"coverageSince":iso(max(metadata["since"],time()-KEEP)), "updated":iso(metadata["updated"])}


def stats(db):
    today = datetime.now(CHINA).replace(hour=0,minute=0,second=0,microsecond=0)
    def group(periods, interval, start, hourly=False):
        query = """SELECT CAST((ts-?)/? AS INTEGER) bucket, count(*) requests,
                   sum(activation) activations,
                   sum(activation AND status BETWEEN 200 AND 299) successfulActivations,
                   sum(status>=400) errors, sum(status=429) limited
                   FROM requests WHERE ts>=? AND ts<? GROUP BY bucket"""
        rows = {row["bucket"]:dict(row) for row in db.execute(query,(start.timestamp(),interval,start.timestamp(),start.timestamp()+periods*interval))}
        out = []
        for i in range(periods):
            label = (start+timedelta(seconds=i*interval)).strftime("%H:00" if hourly else "%m/%d")
            values = {k:rows.get(i,{}).get(k,0) for k in ("requests","activations","successfulActivations","errors","limited")}
            out.append({"label":label,**values})
        return out
    where = "FROM requests WHERE ts>=?"
    statuses = [dict(r) for r in db.execute("SELECT status,count(*) total "+where+" GROUP BY status ORDER BY total DESC,status", (today.timestamp(),))]
    ips = [dict(r) for r in db.execute("SELECT clientIp ip,count(*) total "+where+
           " AND status>=400 AND clientIp IS NOT NULL GROUP BY clientIp ORDER BY total DESC,ip LIMIT 8", (today.timestamp(),))]
    sources = [{"source":SOURCES[r["source"]],"total":r["total"]} for r in db.execute(
        "SELECT source,count(*) total "+where+" GROUP BY source ORDER BY total DESC", (today.timestamp(),))]
    return {"today":group(24,3600,today,True), "days":group(30,86400,today-timedelta(days=29)),
            "statuses":statuses,"ips":ips,"sources":sources,**coverage(db)}
