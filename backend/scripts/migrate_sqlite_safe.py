"""Safe, non-destructive SQLite verification and atomic restore helper for Render Persistent Disk."""

import argparse
import hashlib
import os
import shutil
import sqlite3
import sys
from datetime import datetime, timezone
from pathlib import Path


EXPECTED_TABLES = 23


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def inspect_sqlite(path: Path) -> dict:
    if not path.is_file():
        raise FileNotFoundError(f"SQLite file not found: {path}")

    conn = sqlite3.connect(str(path))
    try:
        integrity = conn.execute("PRAGMA integrity_check").fetchone()[0]
        tables = [
            r[0]
            for r in conn.execute(
                "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
            ).fetchall()
        ]
        counts = {}
        for t in tables:
            counts[t] = conn.execute(f'SELECT COUNT(*) FROM "{t}"').fetchone()[0]
    finally:
        conn.close()

    return {
        "path": str(path),
        "bytes": path.stat().st_size,
        "sha256": sha256_file(path),
        "integrity": integrity,
        "table_count": len(tables),
        "total_rows": sum(counts.values()),
        "tables": counts,
    }


def atomic_sqlite_backup(source: Path, target: Path) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    tmp_target = target.with_name(f"{target.name}.staging_{os.getpid()}")
    if tmp_target.exists():
        tmp_target.unlink()

    src_conn = sqlite3.connect(str(source))
    dst_conn = sqlite3.connect(str(tmp_target))
    try:
        src_conn.backup(dst_conn)
        dst_conn.commit()
    finally:
        dst_conn.close()
        src_conn.close()

    verify = inspect_sqlite(tmp_target)
    if verify["integrity"] != "ok":
        tmp_target.unlink(missing_ok=True)
        raise RuntimeError(f"Staged backup failed integrity check: {verify['integrity']}")

    os.replace(tmp_target, target)


def run_verify(db_path: Path) -> int:
    info = inspect_sqlite(db_path)
    print(f"DB: {info['path']}")
    print(f"Size: {info['bytes']} bytes | SHA256: {info['sha256']}")
    print(f"Integrity: {info['integrity']} | Tables: {info['table_count']} | Total rows: {info['total_rows']}")
    for name, cnt in info["tables"].items():
        print(f"  - {name}: {cnt}")
    return 0 if info["integrity"] == "ok" else 1


def run_restore(source: Path, target: Path, allow_overwrite_populated: bool, run_init_db: bool) -> int:
    src_info = inspect_sqlite(source)
    if src_info["integrity"] != "ok":
        print(f"ABORT: Source DB integrity failed: {src_info['integrity']}", file=sys.stderr)
        return 1
    if src_info["table_count"] < EXPECTED_TABLES or src_info["total_rows"] == 0:
        print(
            f"ABORT: Source DB appears empty or incomplete (tables={src_info['table_count']}, rows={src_info['total_rows']}). Refusing to overwrite target.",
            file=sys.stderr,
        )
        return 1

    if target.exists():
        tgt_info = inspect_sqlite(target)
        print(
            f"Existing target DB detected: tables={tgt_info['table_count']}, rows={tgt_info['total_rows']}, size={tgt_info['bytes']}"
        )
        if tgt_info["total_rows"] > 0 and not allow_overwrite_populated:
            print(
                "ABORT: Target DB already contains data. Pass --allow-overwrite-populated only after confirming you want a pre-restore backup and replacement.",
                file=sys.stderr,
            )
            return 2

        ts = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
        backup_path = target.with_name(f"{target.name}.pre_restore_{ts}.bak")
        atomic_sqlite_backup(target, backup_path)
        print(f"Pre-restore backup created: {backup_path}")

    atomic_sqlite_backup(source, target)

    if run_init_db:
        backend_dir = Path(__file__).resolve().parent.parent
        sys.path.insert(0, str(backend_dir))
        os.environ["DATABASE_URL"] = f"sqlite:///{target.resolve().as_posix()}"
        from app.services.init_db import initialize_database  # noqa: E402

        initialize_database()

    after = inspect_sqlite(target)
    print(
        f"RESTORE VERIFIED: tables={after['table_count']}, total_rows={after['total_rows']}, integrity={after['integrity']}"
    )
    return 0 if after["integrity"] == "ok" and after["table_count"] >= EXPECTED_TABLES else 1


def main() -> int:
    parser = argparse.ArgumentParser(description="Safe SQLite verify & atomic restore helper")
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_verify = sub.add_parser("verify", help="Verify SQLite integrity and table counts")
    p_verify.add_argument("--db", required=True, type=Path)

    p_restore = sub.add_parser("restore", help="Safely restore backup DB to target path")
    p_restore.add_argument("--source", required=True, type=Path)
    p_restore.add_argument("--target", required=True, type=Path)
    p_restore.add_argument("--allow-overwrite-populated", action="store_true")
    p_restore.add_argument("--run-init-db", action="store_true")

    args = parser.parse_args()
    if args.cmd == "verify":
        return run_verify(args.db)
    return run_restore(
        args.source,
        args.target,
        allow_overwrite_populated=args.allow_overwrite_populated,
        run_init_db=args.run_init_db,
    )


if __name__ == "__main__":
    raise SystemExit(main())
