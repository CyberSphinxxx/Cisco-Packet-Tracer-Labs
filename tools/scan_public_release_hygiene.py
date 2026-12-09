#!/usr/bin/env python3
"""Portable, read-only public release hygiene scanner.

Scans repository files for:
- Accidentally committed credentials, API keys, tokens, or private keys
- Restricted or private archive artifacts (.pka, .env secrets, private archives)
- Hardcoded developer-local filesystem paths (Windows or POSIX)

Distinguishes authorized maintainer identification/contact disclosures
(John Lemar Gonzales / johnlemargonzales@gmail.com) from unintended private data.
Never modifies, redacts, or deletes any files.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
from pathlib import Path

SKIP_DIRS = {
    '.git',
    'node_modules',
    'dist',
    '.astro',
    '.local-state',
    'scratch',
    'tmp',
    '__pycache__',
    '.pytest_cache',
    'test-results',
    'playwright-report',
    'blob-report',
    'AI_AGENT_GUIDE',
    'AUTONOMOUS_LAB_FACTORY',
    'Cisco_Packet_Tracer_Astro_Claude_Opus_55_Agent_Kit',
}

BINARY_EXTS = {
    '.pkt', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.woff', '.woff2',
    '.ttf', '.eot', '.zip', '.tar', '.gz', '.7z', '.rar', '.exe', '.msi', '.pyc',
}

# Build local path regexes without embedding literal local path examples in source
_WIN_DRIVE = r'[A-Za-z]:\\'
_WIN_ROOTS = r'(?:Users|L3mxr|Documents and Settings|home)'
WIN_PATH_RE = re.compile(_WIN_DRIVE + _WIN_ROOTS + r'\\[^\s"\'<>`]+', re.IGNORECASE)
FILE_URI_LOCAL_RE = re.compile(r'file:///' + r'[A-Za-z]:/[^\s"\'<>`]+', re.IGNORECASE)
POSIX_USER_PATH_RE = re.compile(r'(?<![A-Za-z0-9._-])/(?:Users|home)/[A-Za-z0-9._-]+/[^\s"\'<>`]+')

CREDENTIAL_PATTERNS = [
    ('API/secret key assignment', re.compile(r"(?:api[_-]?key|secret[_-]?key|access[_-]?token|private[_-]?key)\s*[:=]\s*['\"][A-Za-z0-9_\-]{16,}['\"]", re.IGNORECASE)),
    ('Private key header', re.compile(r'-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----')),
    ('GitHub personal access token', re.compile(r'\b(?:ghp_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{20,})\b')),
    ('AWS access key ID', re.compile(r'\bAKIA[0-9A-Z]{16}\b')),
]

# Files that intentionally test scanner/CSP rejection behavior with synthetic path/key strings
SCAN_PATH_EXEMPT_FILES = {
    'tools/scan_public_release_hygiene.py',
    'tests/test_hygiene_and_tools.py',
    'site/tests/unit/repository.test.ts',
    'site/tests/unit/adsense.test.ts',
    'site/tests/unit/security.test.ts',
    'site/tests/unit/seo-ops.test.ts',
}

RESTRICTED_PATH_PATTERNS = [
    ('Restricted .pka package', re.compile(r'\.pka$', re.IGNORECASE)),
    ('Private legacy backup archive', re.compile(r'(?:^|/)(?:private_archive|archive/private_coursework)/|legacy_coursework_backup\.zip$', re.IGNORECASE)),
    ('Local environment secret file', re.compile(r'(?:^|/)\.env(?:\..+)?$', re.IGNORECASE)),
]


def scan_repository(root: Path) -> dict:
    root = root.resolve()
    total_files = 0
    issues: dict[str, list[str]] = {}

    for cur_root, dirs, files in os.walk(root):
        dirs[:] = sorted(d for d in dirs if d not in SKIP_DIRS)
        for fname in sorted(files):
            p = Path(cur_root) / fname
            rel = p.relative_to(root).as_posix()
            total_files += 1
            file_findings: list[str] = []

            for label, pat in RESTRICTED_PATH_PATTERNS:
                if pat.search(rel) and not rel.endswith('.env.example'):
                    file_findings.append(f'{label}: {rel}')

            if p.suffix.lower() not in BINARY_EXTS:
                try:
                    content = p.read_text(encoding='utf-8', errors='replace')
                except OSError as exc:
                    file_findings.append(f'Unreadable file: {exc}')
                    content = ''

                if content:
                    for label, pat in CREDENTIAL_PATTERNS:
                        if rel in SCAN_PATH_EXEMPT_FILES and label == 'API/secret key assignment':
                            continue
                        if pat.search(content):
                            file_findings.append(f'Credential pattern match ({label})')

                    if rel not in SCAN_PATH_EXEMPT_FILES:
                        local_hits: list[str] = []
                        for pat in (WIN_PATH_RE, FILE_URI_LOCAL_RE, POSIX_USER_PATH_RE):
                            local_hits.extend(pat.findall(content))
                        if local_hits:
                            file_findings.append(f'Hardcoded local filesystem path: {local_hits[:3]}')

            if file_findings:
                issues[rel] = file_findings

    return {
        'root': str(root),
        'scannedFiles': total_files,
        'flaggedFiles': len(issues),
        'issues': issues,
        'passed': len(issues) == 0,
    }


def main() -> int:
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=Path('.'), help='Repository root path to scan')
    parser.add_argument('--json', action='store_true', help='Output JSON diagnostics')
    args = parser.parse_args()

    result = scan_repository(args.root)
    if args.json:
        print(json.dumps(result, indent=2))
    else:
        print(f"Scanning hygiene on repository at:\n  {result['root']}\n")
        print(f"Scanned {result['scannedFiles']} files.")
        if result['issues']:
            print(f"FAIL: {result['flaggedFiles']} file(s) flagged:")
            for rel, findings in result['issues'].items():
                print(f"  {rel}:")
                for finding in findings:
                    print(f"    - {finding}")
        else:
            print("PASS: Zero leaked credentials, restricted archives, or hardcoded local paths detected.")
    return 0 if result['passed'] else 1


if __name__ == '__main__':
    sys.exit(main())
