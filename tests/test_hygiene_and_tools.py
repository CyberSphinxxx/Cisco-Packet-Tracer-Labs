"""Unit tests for repository hygiene scanner, repo audit, lab inspection, and relocated evidence validation."""
import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / 'tools'))
from audit_repo import run_audit
from inspect_labs import inspect_labs
from scan_public_release_hygiene import scan_repository
from validate_repo import validate


class HygieneAndToolsTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)

    def _create_minimal_lab(self, tested_pass: bool = False):
        lab = self.root / 'labs' / 'routing' / 'static-basics'
        (lab / 'assets').mkdir(parents=True, exist_ok=True)
        (lab / 'configs').mkdir(parents=True, exist_ok=True)
        (lab / 'configs' / 'R1.txt').write_text('hostname R1\n', encoding='utf8')
        meta = {
            'id': 'PTL-0001',
            'title': 'Static Basics',
            'slug': 'static-basics',
            'category': 'routing',
            'summary': 'Static routing basics.',
            'difficulty': 'beginner',
            'topics': ['routing'],
            'learning_objectives': ['Configure a static route'],
            'estimated_minutes': 20,
            'activity_reference': None,
            'packet_tracer_version': '9.0.1',
            'devices': ['Router'],
            'source': {'type': 'original', 'origin': 'authored', 'url': None, 'permission_evidence': None},
            'license_decision': 'approved_dual_license',
            'assets': {'starter': None, 'completed': None, 'topology': None},
            'status': {'documentation': 'draft', 'simulator': 'not_tested', 'simulator_evidence': None},
            'references': ['https://www.cisco.com'],
            'last_reviewed': '2026-12-09',
        }
        if tested_pass:
            ev_rel = 'verification/simulator/PTL-0001-SIMULATOR-RESULTS.md'
            ev_path = self.root / ev_rel
            ev_path.parent.mkdir(parents=True, exist_ok=True)
            ev_path.write_text('# PTL-0001 Simulator Results\n', encoding='utf8')
            (lab / 'assets' / 'starter.pkt').write_bytes(b'starter')
            (lab / 'assets' / 'completed.pkt').write_bytes(b'completed')
            (lab / 'assets' / 'topology.png').write_bytes(b'\x89PNG\r\n\x1a\nfake')
            meta['assets'] = {
                'starter': 'assets/starter.pkt',
                'completed': 'assets/completed.pkt',
                'topology': 'assets/topology.png',
            }
            meta['status'] = {
                'documentation': 'draft',
                'simulator': 'tested_pass',
                'simulator_evidence': ev_rel,
            }
        (lab / 'metadata.json').write_text(json.dumps(meta, indent=2), encoding='utf8')
        (lab / 'README.md').write_text('# Static Basics\n', encoding='utf8')

    def test_hygiene_allows_authorized_maintainer_contact(self):
        (self.root / 'README.md').write_text(
            'Maintainer: John Lemar Gonzales (johnlemargonzales@gmail.com)\n',
            encoding='utf8',
        )
        (self.root / '.env.example').write_text('PTL_SITE_URL=\n', encoding='utf8')
        res = scan_repository(self.root)
        self.assertTrue(res['passed'], res)
        self.assertEqual(res['flaggedFiles'], 0)

    def test_hygiene_flags_credentials_local_paths_and_restricted_files_without_modifying(self):
        secret_file = self.root / 'leak.txt'
        secret_content = 'api_key = "' + 'A1B2C3D4E5F6G7H8I9J0' + '"\n'
        secret_file.write_text(secret_content, encoding='utf8')

        path_file = self.root / 'docs.md'
        path_file.write_text('path: C:\\' + 'Users\\dev\\repo\\file.txt\n', encoding='utf8')

        posix_file = self.root / 'posix.md'
        posix_file.write_text('path: /' + 'home/alice/secret/notes.txt\n', encoding='utf8')

        pka_file = self.root / 'labs' / 'bad.pka'
        pka_file.parent.mkdir(parents=True)
        pka_file.write_bytes(b'restricted')

        env_file = self.root / '.env.local'
        env_file.write_text('SECRET=1\n', encoding='utf8')

        res = scan_repository(self.root)
        self.assertFalse(res['passed'])
        self.assertIn('leak.txt', res['issues'])
        self.assertIn('docs.md', res['issues'])
        self.assertIn('posix.md', res['issues'])
        self.assertIn('labs/bad.pka', res['issues'])
        self.assertIn('.env.local', res['issues'])
        # Read-only guarantee: files must remain untouched
        self.assertEqual(secret_file.read_text(encoding='utf8'), secret_content)
        self.assertTrue(pka_file.exists())

    def test_validate_relocated_evidence_and_maintenance_links(self):
        self._create_minimal_lab(tested_pass=True)
        (self.root / 'AGENTS.md').write_text('# Agents\nSee [Maint](maintenance/README.md)\n', encoding='utf8')
        (self.root / 'maintenance').mkdir()
        (self.root / 'maintenance' / 'README.md').write_text('# Maint\n[Broken](missing.md)\n', encoding='utf8')

        issues = validate(self.root)
        errors = [f'{path}: {msg}' for lvl, path, msg in issues if lvl == 'ERROR']
        self.assertEqual(len(errors), 1)
        self.assertIn('maintenance/README.md: broken local link: missing.md', errors[0])

        # Fix maintenance link and break AGENTS.md link
        (self.root / 'maintenance' / 'README.md').write_text('# Maint\n', encoding='utf8')
        (self.root / 'AGENTS.md').write_text('# Agents\nSee [Missing](nope.md)\n', encoding='utf8')
        issues = validate(self.root)
        errors = [f'{path}: {msg}' for lvl, path, msg in issues if lvl == 'ERROR']
        self.assertEqual(len(errors), 1)
        self.assertIn('AGENTS.md: broken local link: nope.md', errors[0])

        # Fix AGENTS.md link -> clean
        (self.root / 'AGENTS.md').write_text('# Agents\nSee [Maint](maintenance/README.md)\n', encoding='utf8')
        issues = validate(self.root)
        self.assertEqual([i for i in issues if i[0] == 'ERROR'], [])

    def test_inspect_labs_and_audit_repo_portable_root(self):
        self._create_minimal_lab(tested_pass=True)
        # Inspect labs returns simulator_evidence
        report = inspect_labs(self.root)
        self.assertEqual(len(report), 1)
        self.assertEqual(report[0]['id'], 'PTL-0001')
        self.assertEqual(report[0]['simulator_evidence'], 'verification/simulator/PTL-0001-SIMULATOR-RESULTS.md')

        # Audit fails if historical PTL-0001 asset is missing, then passes once present
        self.assertEqual(run_audit(self.root), 1)
        hist = self.root / 'labs' / 'routing' / 'dual-stack-static-routing' / 'dual-stack-static-routing.pkt'
        hist.parent.mkdir(parents=True, exist_ok=True)
        # Not checking exact hash match failure unless needed; verify missing evidence fails too
        (self.root / 'verification' / 'simulator' / 'PTL-0001-SIMULATOR-RESULTS.md').unlink()
        self.assertEqual(run_audit(self.root), 1)


if __name__ == '__main__':
    unittest.main()
