#!/usr/bin/env python3
"""Claims verification workbench — guided, fail-closed editing of facts.md (no automatic verification).

    python3 scripts/claims-workbench.py list [--work SLUG] [--json]
    python3 scripts/claims-workbench.py show SLUG N
    python3 scripts/claims-workbench.py verify SLUG N --source-url URL --accessed YYYY-MM-DD \\
        --confidence confirmed|probable|disputed [--note TEXT] [--dry-run]
    python3 scripts/claims-workbench.py verify --from-csv rows.csv [--dry-run]

What it does
  * lists the *open* claims exactly as scripts/content-queue.py defines them (source TODO/empty or
    confidence "unverified"), cheapest work first;
  * for one claim, writes the source URL (with the access date), the confidence and an optional note
    back into that row of facts.md, leaving every other byte of the file untouched;
  * writes a timestamped backup under docs/content-work/backups/facts/<slug>/ before the first change;
  * appends one JSON line per change to docs/content-work/audit.jsonl (before/after + file SHA-256).

What it refuses (fail-closed)
  * a source that is not an http(s) URL, a placeholder/local host, or a future/invalid access date;
  * confidence "unverified" (that is precisely an open claim) or an unknown value;
  * TODO/TBD/FIXME/placeholder/XXX in any supplied field;
  * an unknown work or claim number, or a claim that is already resolved (use --force to change it).

What it never does
  * it never edits meta.yaml, fa.mdx or media.yaml, and never sets status/verified: publication stays the
    owner's manual decision (scripts/content-promote.py + a hand edit of meta.yaml).
"""
from __future__ import annotations

import csv
import hashlib
import json
import os
import re
import shutil
import sys
from datetime import date, datetime, timezone
from pathlib import Path
from urllib.parse import urlparse

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:  # pragma: no cover - legacy console
    pass

DEFAULT_ROOT = Path(__file__).resolve().parent.parent
CONFIDENCE = ("confirmed", "probable", "disputed")
PLACEHOLDER_HOSTS = {"example.org", "example.com", "www.example.org", "www.example.com", "localhost", "127.0.0.1", "0.0.0.0"}
PLACEHOLDER = re.compile(r"(\bTODO\b|\bTBD\b|\bFIXME\b|\bplaceholder\b|\bXXX\b|\?\?\?)", re.IGNORECASE)
ROW = re.compile(r"^\|\s*(\d+)\s*\|")
CSV_FIELDS = ("slug", "n", "source_url", "accessed", "confidence", "note")


# --------------------------------------------------------------------------- parsing
def split_cells(line: str) -> list[str]:
    """Split a markdown table row into cells, honouring an escaped pipe (\\|)."""
    body = line.strip()
    if body.startswith("|"):
        body = body[1:]
    if body.endswith("|"):
        body = body[:-1]
    cells: list[str] = []
    cur: list[str] = []
    i = 0
    while i < len(body):
        ch = body[i]
        if ch == "\\" and i + 1 < len(body) and body[i + 1] == "|":
            cur.append("|")
            i += 2
            continue
        if ch == "|":
            cells.append("".join(cur).strip())
            cur = []
        else:
            cur.append(ch)
        i += 1
    cells.append("".join(cur).strip())
    return cells


def render_row(number: int, cells: list[str]) -> str:
    safe = [c.replace("|", "\\|").replace("\n", " ").strip() for c in cells]
    return f"| {number} | " + " | ".join(safe) + " |"


def parse_rows(lines: list[str]) -> list[dict]:
    """Every numbered facts.md row: {n, cells, line}. `cells` is everything after the number."""
    rows = []
    for idx, line in enumerate(lines):
        m = ROW.match(line)
        if not m:
            continue
        cells = split_cells(line)
        if len(cells) < 6:  # not the claims table (e.g. a two-column identity table)
            continue
        rows.append({"n": int(m.group(1)), "cells": cells[1:], "line": idx})
    return rows


def body_lines(raw: str) -> list[str]:
    """Split keeping line endings so a rewrite cannot normalise CRLF/LF in the rest of the file."""
    return raw.splitlines(keepends=True)


def claim_state(cells: list[str]) -> dict:
    source = cells[2] if len(cells) > 2 else ""
    confidence = cells[3].lower() if len(cells) > 3 else ""
    note = cells[4] if len(cells) > 4 else ""
    return {
        "claim": cells[0] if cells else "",
        "section": cells[1] if len(cells) > 1 else "",
        "source": source,
        "confidence": confidence,
        "note": note,
        "high": note.startswith("H"),
        "open": source.upper() in ("TODO", "") or confidence == "unverified",
    }


def load_work(root: Path, slug: str) -> tuple[Path, list[str]]:
    path = root / "content" / "heritage" / slug / "facts.md"
    if not path.is_file():
        raise SystemExit(f"unknown work (no facts.md): {slug}")
    return path, body_lines(path.read_bytes().decode("utf-8"))


# --------------------------------------------------------------------------- validation
def validate_source(value: str) -> str | None:
    raw = (value or "").strip()
    if not raw:
        return "source URL is empty"
    if PLACEHOLDER.search(raw):
        return "source contains a placeholder marker (TODO/TBD/FIXME/XXX)"
    parsed = urlparse(raw)
    if parsed.scheme not in ("http", "https"):
        return "source must be an http(s) URL"
    host = (parsed.hostname or "").lower()
    if not host or "." not in host:
        return "source URL has no real host"
    if host in PLACEHOLDER_HOSTS or host.endswith((".test", ".invalid", ".local")):
        return f"source URL host is a placeholder/local host: {host}"
    return None


def validate_date(value: str, today: date | None = None) -> str | None:
    raw = (value or "").strip()
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", raw):
        return "accessed date must be YYYY-MM-DD"
    try:
        parsed = date.fromisoformat(raw)
    except ValueError:
        return "accessed date is not a real calendar date"
    if parsed < date(1990, 1, 1):
        return "accessed date is implausibly old"
    if parsed > (today or date.today()):
        return "accessed date is in the future"
    return None


def validate_confidence(value: str) -> str | None:
    if value not in CONFIDENCE:
        return f"confidence must be one of: {', '.join(CONFIDENCE)} (not 'unverified')"
    return None


def validate_note(value: str) -> str | None:
    if PLACEHOLDER.search(value or ""):
        return "note contains a placeholder marker (TODO/TBD/FIXME/XXX)"
    return None


# --------------------------------------------------------------------------- audit + write
def sha256(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def stamp() -> str:
    return datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")


def backup_file(root: Path, slug: str, path: Path) -> Path:
    dest_dir = root / "docs" / "content-work" / "backups" / "facts" / slug
    dest_dir.mkdir(parents=True, exist_ok=True)
    base = dest_dir / f"facts.{stamp()}.md"
    dest, i = base, 1
    while dest.exists():
        i += 1
        dest = dest_dir / f"facts.{stamp()}-{i}.md"
    shutil.copyfile(path, dest)
    return dest


def append_audit(root: Path, entry: dict) -> Path:
    audit = root / "docs" / "content-work" / "audit.jsonl"
    audit.parent.mkdir(parents=True, exist_ok=True)
    with audit.open("a", encoding="utf-8", newline="\n") as fh:
        fh.write(json.dumps(entry, ensure_ascii=False, sort_keys=True) + "\n")
    return audit


def atomic_write(path: Path, text: str) -> None:
    tmp = path.with_name(path.name + ".tmp")
    tmp.write_bytes(text.encode("utf-8"))
    os.replace(tmp, path)


# --------------------------------------------------------------------------- operations
def apply_verification(root: Path, slug: str, number: int, source: str, accessed: str, confidence: str,
                       note: str | None, *, force: bool = False, dry_run: bool = False) -> dict:
    path, lines = load_work(root, slug)
    rows = parse_rows(lines)
    target = next((r for r in rows if r["n"] == number), None)
    if target is None:
        raise SystemExit(f"claim #{number} not found in {slug}/facts.md")
    current = claim_state(target["cells"])
    if not current["open"] and not force:
        raise SystemExit(f"claim #{number} is already resolved ({current['source']}, {current['confidence']}); use --force to change it")

    cells = list(target["cells"])
    while len(cells) < 5:
        cells.append("")
    before = {"source": cells[2], "confidence": cells[3], "note": cells[4]}
    cells[2] = f"{source.strip()} (accessed {accessed})"
    cells[3] = confidence
    if note is not None:
        cells[4] = note.strip()
    after = {"source": cells[2], "confidence": cells[3], "note": cells[4]}

    original = lines[target["line"]]
    if original.endswith("\r\n"):
        ending = "\r\n"
    elif original.endswith("\n"):
        ending = "\n"
    else:
        ending = ""
    indent = original[: len(original) - len(original.lstrip())]
    lines[target["line"]] = indent + render_row(number, cells) + ending
    new_raw = "".join(lines)

    result = {
        "work": slug,
        "claim": number,
        "claim_text": current["claim"],
        "before": before,
        "after": after,
        "file": f"content/heritage/{slug}/facts.md",
        "sha256_before": sha256(path.read_bytes().decode("utf-8")),
        "sha256_after": sha256(new_raw),
        "dry_run": dry_run,
    }
    if dry_run:
        return result

    result["backup"] = str(backup_file(root, slug, path).relative_to(root)).replace("\\", "/")
    atomic_write(path, new_raw)
    result["audit"] = str(append_audit(root, {
        "ts": datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z"),
        "tool": "claims-workbench",
        "version": 1,
        "action": "verify-claim",
        **{k: result[k] for k in ("work", "claim", "before", "after", "file", "sha256_before", "sha256_after", "backup")},
    }).relative_to(root)).replace("\\", "/")
    return result


# --------------------------------------------------------------------------- reports
def work_rows(root: Path) -> list[dict]:
    heritage = root / "content" / "heritage"
    out = []
    for directory in sorted(p for p in heritage.iterdir() if (p / "facts.md").is_file()):
        _, lines = load_work(root, directory.name)
        claims = [{"n": r["n"], **claim_state(r["cells"])} for r in parse_rows(lines)]
        open_claims = [c for c in claims if c["open"]]
        out.append({"slug": directory.name, "claims": claims, "open": open_claims})
    return out


def cmd_list(root: Path, work: str | None, as_json: bool) -> int:
    rows = work_rows(root)
    if work:
        rows = [r for r in rows if r["slug"] == work]
        if not rows:
            return fail(f"unknown work: {work}")
    ranked = sorted(rows, key=lambda r: (sum(1 for c in r["open"] if c["high"]), len(r["open"]), r["slug"]))
    if as_json:
        print(json.dumps([{"slug": r["slug"], "open": len(r["open"]), "high": sum(1 for c in r["open"] if c["high"]),
                           "claims": [{"n": c["n"], "claim": c["claim"], "section": c["section"], "note": c["note"]}
                                      for c in sorted(r["open"], key=lambda c: (not c["high"], c["n"]))]} for r in ranked],
                         ensure_ascii=False, indent=2))
        return 0
    total = sum(len(r["open"]) for r in ranked)
    print(f"open claims: {total} across {len(ranked)} work(s)")
    for r in ranked:
        high = sum(1 for c in r["open"] if c["high"])
        print(f"\n{r['slug']} — {len(r['open'])} open ({high} H)")
        for c in sorted(r["open"], key=lambda c: (not c["high"], c["n"])):
            print(f"  #{c['n']}{' [H]' if c['high'] else ''} {c['claim'][:88]}")
    return 0


def cmd_show(root: Path, slug: str, number: int) -> int:
    path, lines = load_work(root, slug)
    target = next((r for r in parse_rows(lines) if r["n"] == number), None)
    if target is None:
        return fail(f"claim #{number} not found in {slug}/facts.md")
    state = claim_state(target["cells"])
    print(f"{slug} — claim #{number} ({'open' if state['open'] else 'resolved'})")
    print(f"  claim:      {state['claim']}")
    print(f"  section:    {state['section']}")
    print(f"  source:     {state['source'] or '(empty)'}")
    print(f"  confidence: {state['confidence'] or '(empty)'}")
    print(f"  note:       {state['note'] or '(empty)'}")
    return 0


def cmd_verify(root: Path, args: list[str]) -> int:
    from_csv = value_of(args, "--from-csv")
    dry_run = "--dry-run" in args
    force = "--force" in args
    if from_csv:
        return verify_csv(root, Path(from_csv), dry_run=dry_run, force=force)

    slug = positional(args, 0)
    raw_number = positional(args, 1)
    if not slug or not raw_number or not raw_number.isdigit():
        return fail("usage: verify SLUG N --source-url URL --accessed YYYY-MM-DD --confidence confirmed|probable|disputed")
    source = value_of(args, "--source-url") or ""
    accessed = value_of(args, "--accessed") or ""
    confidence = (value_of(args, "--confidence") or "").lower()
    note = value_of(args, "--note")

    problems = [p for p in (validate_source(source), validate_date(accessed), validate_confidence(confidence),
                            validate_note(note) if note is not None else None) if p]
    if problems:
        for p in problems:
            print(f"  ✘ {p}", file=sys.stderr)
        return 1
    result = apply_verification(root, slug, int(raw_number), source, accessed, confidence, note, force=force, dry_run=dry_run)
    print_result(result)
    return 0


def verify_csv(root: Path, path: Path, *, dry_run: bool, force: bool) -> int:
    if not path.is_file():
        return fail(f"CSV not found: {path}")
    with path.open("r", encoding="utf-8-sig", newline="") as fh:
        reader = csv.DictReader(fh)
        missing = [f for f in CSV_FIELDS if f not in (reader.fieldnames or [])]
        if missing:
            return fail(f"CSV is missing column(s): {', '.join(missing)}")
        rows = list(reader)
    if not rows:
        return fail("CSV has no rows")
    # Fail-closed: validate every row before writing anything.
    errors = []
    for i, row in enumerate(rows, start=2):
        problems = [p for p in (validate_source(row.get("source_url") or ""), validate_date(row.get("accessed") or ""),
                                validate_confidence((row.get("confidence") or "").lower()),
                                validate_note(row.get("note") or "")) if p]
        if not (row.get("n") or "").strip().isdigit():
            problems.append("n must be a claim number")
        if problems:
            errors.append(f"row {i} ({row.get('slug', '?')}#{row.get('n', '?')}): " + "; ".join(problems))
    if errors:
        for e in errors:
            print(f"  ✘ {e}", file=sys.stderr)
        print("  no file was changed (fail-closed batch)", file=sys.stderr)
        return 1
    results = [apply_verification(root, row["slug"].strip(), int(row["n"]), row["source_url"].strip(),
                                  row["accessed"].strip(), row["confidence"].strip().lower(),
                                  (row.get("note") or None), force=force, dry_run=dry_run) for row in rows]
    for result in results:
        print_result(result)
    print(f"\n{len(results)} claim(s) {'would be ' if dry_run else ''}verified")
    return 0


def print_result(result: dict) -> None:
    print(f"{'DRY-RUN ' if result['dry_run'] else ''}{result['work']} #{result['claim']}: "
          f"{result['before']['source'] or '(empty)'} / {result['before']['confidence'] or '(empty)'} "
          f"→ {result['after']['source']} / {result['after']['confidence']}")
    if result.get("backup"):
        print(f"  backup: {result['backup']}")
    if result.get("audit"):
        print(f"  audit:  {result['audit']}")


# --------------------------------------------------------------------------- cli plumbing
def value_of(argv: list[str], flag: str) -> str | None:
    if flag in argv:
        i = argv.index(flag)
        if i + 1 < len(argv) and not argv[i + 1].startswith("--"):
            return argv[i + 1]
    for arg in argv:
        if arg.startswith(flag + "="):
            return arg.split("=", 1)[1]
    return None


def positional(argv: list[str], index: int) -> str | None:
    taken = set()
    for flag in ("--source-url", "--accessed", "--confidence", "--note", "--from-csv", "--root"):
        value = value_of(argv, flag)
        if value is not None:
            taken.add(value)
    free = []
    skip = False
    for arg in argv:
        if skip:
            skip = False
            continue
        if arg in ("--source-url", "--accessed", "--confidence", "--note", "--from-csv", "--root"):
            skip = True
            continue
        if arg.startswith("--"):
            continue
        if arg in taken:
            continue
        free.append(arg)
    return free[index] if index < len(free) else None


def fail(message: str) -> int:
    print(message, file=sys.stderr)
    return 2


def main(argv: list[str] | None = None) -> int:
    argv = list(sys.argv[1:] if argv is None else argv)
    root = DEFAULT_ROOT
    given_root = value_of(argv, "--root")
    if given_root:
        root = Path(given_root).resolve()
        argv = [a for a in argv if a != "--root" and a != given_root and not a.startswith("--root=")]
    if not argv:
        print(__doc__)
        return 2
    command, rest = argv[0], argv[1:]
    if command == "list":
        return cmd_list(root, value_of(rest, "--work"), "--json" in rest)
    if command == "show":
        slug, number = positional(rest, 0), positional(rest, 1)
        if not slug or not number or not number.isdigit():
            return fail("usage: show SLUG N")
        return cmd_show(root, slug, int(number))
    if command == "verify":
        return cmd_verify(root, rest)
    print(f"unknown command: {command}\n\n{__doc__}", file=sys.stderr)
    return 2


if __name__ == "__main__":
    sys.exit(main())