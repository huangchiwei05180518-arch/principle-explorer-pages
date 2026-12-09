"""Run the three deterministic Ready/Valid tests and aggregate their named bins."""

import argparse
from pathlib import Path
import re
import subprocess


CASES = {
    "SMOKE": (2, 2, 0),
    "REPLACE": (2, 2, 0),
    "CANCEL": (2, 1, 1),
}
BIN_NAMES = ("transfer", "replace", "cancel")


def run_case(binary, mode, output_dir):
    result = subprocess.run(
        [str(binary), f"+CASE={mode}"], text=True,
        stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=30,
    )
    log_path = output_dir / f"{mode.lower()}.log"
    log_path.write_text(result.stdout, encoding="utf-8")
    accepted, delivered, cancelled = CASES[mode]
    pass_line = (
        f"[COURSE_PASS] {mode} accepted={accepted} "
        f"delivered={delivered} cancelled={cancelled}"
    )
    counts = [
        re.search(rf"(?m)^\s*{label}\s*:\s*(\d+)\s*$", result.stdout)
        for label in ("UVM_ERROR", "UVM_FATAL")
    ]
    match = re.search(r"\[COURSE_COVER\] transfer=([01]) replace=([01]) cancel=([01])", result.stdout)
    if result.returncode or pass_line not in result.stdout or not match or any(
        count is None or count[1] != "0" for count in counts
    ):
        raise SystemExit(f"FAIL {mode}: inspect {log_path}")
    hits = {name for name, bit in zip(BIN_NAMES, match.groups()) if bit == "1"}
    required = {"transfer"}
    if mode == "REPLACE":
        required.add("replace")
    if mode == "CANCEL":
        required.add("cancel")
    if not hits.issuperset(required):
        raise SystemExit(f"FAIL {mode}: missing named observations in {log_path}")
    return hits


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("binary", type=Path, help="path to compiled simulation")
    parser.add_argument("--logs", type=Path, default=Path("uvm-course-logs"))
    args = parser.parse_args()
    binary = args.binary.resolve()
    if not binary.is_file():
        parser.error(f"simulation not found: {binary}")
    args.logs.mkdir(parents=True, exist_ok=True)
    merged = set()
    for mode in CASES:
        try:
            hits = run_case(binary, mode, args.logs)
        except subprocess.TimeoutExpired:
            raise SystemExit(f"FAIL {mode}: simulation timed out")
        except OSError as exc:
            raise SystemExit(f"FAIL {mode}: {exc}")
        merged.update(hits)
        print(f"{mode}: PASS; bins {', '.join(n for n in BIN_NAMES if n in hits)}")
    missing = set(BIN_NAMES) - merged
    if missing:
        raise SystemExit(f"FAIL missing bins: {', '.join(sorted(missing))}")
    print(f"PLAN: {len(merged)}/{len(BIN_NAMES)} named bins")


if __name__ == "__main__":
    main()
