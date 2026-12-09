#!/usr/bin/env python3
"""Inspect lab metadata, README structure, configs, and assets."""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path


def inspect_labs(root: Path) -> list[dict]:
    labs_dir = root / 'labs'
    report: list[dict] = []
    if not labs_dir.is_dir():
        return report

    for cat in sorted(p for p in labs_dir.iterdir() if p.is_dir()):
        for lab in sorted(p for p in cat.iterdir() if p.is_dir()):
            meta_p = lab / 'metadata.json'
            readme_p = lab / 'README.md'
            configs_dir = lab / 'configs'
            assets_dir = lab / 'assets'

            info: dict = {
                'cat': cat.name,
                'slug': lab.name,
                'has_meta': meta_p.exists(),
                'has_readme': readme_p.exists(),
                'has_configs': configs_dir.exists(),
                'config_files': sorted(f.name for f in configs_dir.iterdir()) if configs_dir.exists() else [],
                'has_assets': assets_dir.exists(),
                'asset_files': sorted(f.name for f in assets_dir.iterdir()) if assets_dir.exists() else [],
            }
            if meta_p.exists():
                meta = json.loads(meta_p.read_text(encoding='utf-8'))
                info['id'] = meta.get('id')
                info['title'] = meta.get('title')
                info['difficulty'] = meta.get('difficulty')
                info['doc_status'] = meta.get('status', {}).get('documentation')
                info['sim_status'] = meta.get('status', {}).get('simulator')
                info['simulator_evidence'] = meta.get('status', {}).get('simulator_evidence')
                info['starter'] = meta.get('assets', {}).get('starter')
                info['completed'] = meta.get('assets', {}).get('completed')
                info['topology_asset'] = meta.get('assets', {}).get('topology')
                info['devices'] = meta.get('devices')

            if readme_p.exists():
                txt = readme_p.read_text(encoding='utf-8', errors='replace')
                headings = re.findall(r'^##\s+(.+?)\s*$', txt, flags=re.M)
                info['headings_count'] = len(headings)
                info['headings'] = headings
                info['has_addressing_table'] = 'Addressing Table' in headings
                info['has_walkthrough'] = 'Configuration Walkthrough' in headings
                info['lines'] = len(txt.splitlines())

            report.append(info)
    return report


def main() -> int:
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=Path('.'), help='Repository root path')
    parser.add_argument('--json', action='store_true', help='Output JSON')
    args = parser.parse_args()

    report = inspect_labs(args.root.resolve())
    if args.json:
        print(json.dumps(report, indent=2))
        return 0

    for r in report:
        print(f"[{r.get('id')}] {r['slug']} ({r['cat']})")
        print(f"  Meta: {r['has_meta']}, Readme: {r['has_readme']} ({r.get('lines', 0)} lines, {r.get('headings_count', 0)} H2s)")
        print(f"  Configs: {r['config_files']}")
        print(f"  Assets: {r['asset_files']} (starter={r.get('starter')}, completed={r.get('completed')})")
        print(f"  Doc: {r.get('doc_status')}, Sim: {r.get('sim_status')}, Evidence: {r.get('simulator_evidence')}")
    return 0


if __name__ == '__main__':
    sys.exit(main())
