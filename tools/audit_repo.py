#!/usr/bin/env python3
"""Independent comprehensive repository audit script."""
from __future__ import annotations

import argparse
import hashlib
import json
import subprocess
import sys
from pathlib import Path


def run_audit(root: Path) -> int:
    root = root.resolve()
    errors = 0
    print("=" * 60)
    print("INDEPENDENT REPOSITORY AUDIT REPORT")
    print(f"Workspace: {root}")
    print("=" * 60)

    # 1. Git Status & Current Branch
    print("\n--- 1. GIT STATUS & REVISION ---")
    try:
        branch = subprocess.check_output(['git', 'branch', '--show-current'], cwd=root, text=True).strip()
        head = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=root, text=True).strip()
        print(f"Active Branch: {branch}")
        print(f"Checked HEAD:  {head}")
        status = subprocess.check_output(['git', 'status', '--short'], cwd=root, text=True).strip()
        print(f"Worktree status lines: {len(status.splitlines()) if status else 0}")
    except Exception as e:
        print(f"Git inspection note: {e}")

    # 2. Preserved Historical PTL-0001 Binary Asset Integrity
    print("\n--- 2. PRESERVED HISTORICAL BINARY ASSET INTEGRITY ---")
    pkt = root / 'labs' / 'routing' / 'dual-stack-static-routing' / 'dual-stack-static-routing.pkt'
    if pkt.exists():
        calc_sha = hashlib.sha256(pkt.read_bytes()).hexdigest()
        expected_sha = '8d7f62a8b4e36ef0a6efb613b92e84dbed3f1c34cb5d268b9d2b7db487680b31'
        print(f"Path: {pkt.relative_to(root).as_posix()}")
        print(f"Size: {pkt.stat().st_size} bytes")
        print(f"SHA-256: {calc_sha}")
        match = calc_sha == expected_sha
        print(f"Matches recorded baseline SHA-256: {match}")
        if not match:
            errors += 1
    else:
        print(f"ERROR: Historical PTL-0001 asset not found at {pkt}")
        errors += 1

    # 3. Lab Catalog Enumeration
    print("\n--- 3. LAB CATALOG ENUMERATION ---")
    labs_dir = root / 'labs'
    labs = []
    cat_counts: dict[str, int] = {}
    diff_counts: dict[str, int] = {}
    doc_counts: dict[str, int] = {}
    sim_counts: dict[str, int] = {}

    if labs_dir.is_dir():
        for cat_dir in sorted(p for p in labs_dir.iterdir() if p.is_dir()):
            for lab_dir in sorted(p for p in cat_dir.iterdir() if p.is_dir()):
                meta_file = lab_dir / 'metadata.json'
                if meta_file.exists():
                    meta = json.loads(meta_file.read_text(encoding='utf-8'))
                    labs.append((meta['id'], cat_dir.name, lab_dir.name, meta, lab_dir))
                    cat_counts[cat_dir.name] = cat_counts.get(cat_dir.name, 0) + 1
                    diff = meta.get('difficulty', 'unknown')
                    diff_counts[diff] = diff_counts.get(diff, 0) + 1
                    doc = meta.get('status', {}).get('documentation', 'unknown')
                    doc_counts[doc] = doc_counts.get(doc, 0) + 1
                    sim = meta.get('status', {}).get('simulator', 'unknown')
                    sim_counts[sim] = sim_counts.get(sim, 0) + 1

    print(f"Total Active Labs in labs/: {len(labs)}")
    for lid, cat, slug, m, _ in labs:
        print(f"  [{lid}] {cat}/{slug:<40} | Diff: {m.get('difficulty'):<12} | Doc: {m.get('status',{}).get('documentation'):<10} | Sim: {m.get('status',{}).get('simulator')}")

    print("\nBreakdown by Category:")
    for c, count in sorted(cat_counts.items()):
        print(f"  {c:<22}: {count}")

    print("\nBreakdown by Difficulty:")
    for d, count in sorted(diff_counts.items()):
        print(f"  {d:<12}: {count}")

    print("\nBreakdown by Documentation Status:")
    for s, count in sorted(doc_counts.items()):
        print(f"  {s:<12}: {count}")

    print("\nBreakdown by Simulator Verification Status:")
    for s, count in sorted(sim_counts.items()):
        print(f"  {s:<12}: {count}")

    # 4. Simulator Verification Evidence & Restricted Asset Audit
    print("\n--- 4. SIMULATOR VERIFICATION EVIDENCE & RESTRICTED ASSET AUDIT ---")
    tested_labs = [entry for entry in labs if entry[3].get('status', {}).get('simulator') == 'tested_pass']
    evidence_resolved = 0
    missing_evidence = []
    for lid, _, _, m, lab_dir in tested_labs:
        ev = m.get('status', {}).get('simulator_evidence')
        if ev and ((root / ev).is_file() or (lab_dir / ev).is_file()):
            evidence_resolved += 1
        else:
            missing_evidence.append(f"{lid}: {ev}")
            errors += 1
    sim_reports = sorted((root / 'verification' / 'simulator').glob('PTL-*-SIMULATOR-RESULTS.md')) if (root / 'verification' / 'simulator').is_dir() else []
    pka_files = []
    for folder in ['labs', 'projects']:
        fpath = root / folder
        if fpath.is_dir():
            pka_files.extend(p.relative_to(root).as_posix() for p in fpath.rglob('*.pka'))
    if pka_files:
        errors += len(pka_files)
    print(f"Simulator reports in verification/simulator/: {len(sim_reports)}")
    print(f"tested_pass labs with resolved evidence:      {evidence_resolved}/{len(tested_labs)}")
    if missing_evidence:
        print(f"ERROR missing evidence: {missing_evidence}")
    print(f"Restricted .pka files in labs/ or projects/:  {len(pka_files)}")

    # 5. Capstone Projects Check
    print("\n--- 5. CAPSTONE PROJECTS AUDIT ---")
    projects_dir = root / 'projects'
    proj_dir = projects_dir / 'small-office-network'
    proj_readme = proj_dir / 'README.md'
    print(f"Small Office Capstone Project Present: {proj_readme.exists()}")
    all_projs = sorted(d for d in projects_dir.glob('*') if d.is_dir()) if projects_dir.is_dir() else []
    print(f"Total Capstone Projects Present: {len(all_projs)}")
    for pd in all_projs:
        p_readme = pd / 'README.md'
        p_starter = pd / 'assets' / 'starter.pkt'
        p_completed = pd / 'assets' / 'completed.pkt'
        p_topology = pd / 'assets' / 'topology.png'
        p_ver = pd / 'verification.md'
        diff = False
        if p_starter.exists() and p_completed.exists():
            diff = p_starter.stat().st_size != p_completed.stat().st_size or p_starter.read_bytes() != p_completed.read_bytes()
        print(f"  [{pd.name}] readme={p_readme.exists()}, starter={p_starter.exists()}, completed={p_completed.exists()}, topo={p_topology.exists()}, ver={p_ver.exists()}, diff={diff}")
        if not (p_readme.exists() and p_starter.exists() and p_completed.exists() and p_topology.exists() and p_ver.exists() and diff):
            errors += 1

    # 6. Simulator Assets Verification
    print("\n--- 6. SIMULATOR DELIVERABLES AUDIT ---")
    total_starters = 0
    total_completed = 0
    total_topos = 0
    non_identical_pairs = 0
    all_entities = [ent for ent in list(labs_dir.glob('*/*')) + all_projs if ent.is_dir()]
    expected_total = len(all_entities)
    for ent in all_entities:
        s = ent / 'assets' / 'starter.pkt'
        c = ent / 'assets' / 'completed.pkt'
        t = ent / 'assets' / 'topology.png'
        if s.is_file() and s.stat().st_size > 0:
            total_starters += 1
        if c.is_file() and c.stat().st_size > 0:
            total_completed += 1
        if t.is_file() and t.stat().st_size > 0:
            total_topos += 1
        if s.is_file() and c.is_file():
            if s.stat().st_size != c.stat().st_size or s.read_bytes() != c.read_bytes():
                non_identical_pairs += 1
    print(f"Verified starter.pkt deliverables:   {total_starters}/{expected_total}")
    print(f"Verified completed.pkt deliverables: {total_completed}/{expected_total}")
    print(f"Verified topology.png captures:      {total_topos}/{expected_total}")
    print(f"Non-identical starter/completed:     {non_identical_pairs}/{expected_total}")

    # 7. Learning Paths & Policies Check
    print("\n--- 7. LEARNING PATHS & POLICIES AUDIT ---")
    paths_dir = root / 'learning-paths'
    paths = sorted(p.name for p in paths_dir.glob('*.md')) if paths_dir.is_dir() else []
    print(f"Learning paths present ({len(paths)}): {paths}")
    inv = root / 'maintenance' / 'policies' / 'advertising-inventory.json'
    print(f"AdSense policy inventory present: {inv.is_file()}")

    print("\n" + "=" * 60)
    verdict = "Complete and Consistent" if errors == 0 else f"FAILED ({errors} error(s))"
    print(f"AUDIT SUMMARY: {verdict}")
    print("=" * 60)
    return 1 if errors else 0


def main() -> int:
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=Path(__file__).resolve().parent.parent, help='Repository root path')
    args = parser.parse_args()
    return run_audit(args.root)


if __name__ == '__main__':
    sys.exit(main())
