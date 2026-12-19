"""Cross-check learner-facing claims against the canonical activity files."""
import hashlib
import json
import re
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


class ContentConsistencyTests(unittest.TestCase):
    def test_ping_pass_does_not_hide_loss(self):
        guides = list(ROOT.glob("labs/*/*/verification.md"))
        guides.extend(ROOT.glob("projects/*/verification.md"))
        evidence = list(ROOT.glob("verification/simulator/*-SIMULATOR-RESULTS.md"))
        for path in guides + evidence:
            for number, row in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
                if not row.startswith("|") or "POS-" not in row or "PASS" not in row:
                    continue
                if not re.search(r"4/4 replies|4/4 .*replies|(?<!\d)0% loss", row, re.I):
                    continue
                with self.subTest(file=str(path.relative_to(ROOT)), line=number):
                    self.assertNotIn("request timed out", row.lower())

    def test_repeat_summaries_match_archived_output(self):
        for path in ROOT.glob("verification/simulator/*-SIMULATOR-RESULTS.md"):
            text = path.read_text(encoding="utf-8")
            for test_id, summary in re.findall(r"\| (POS-\d+) \|.*?Retest on .*? · (.*?) replies on successive runs", text):
                with self.subTest(file=path.name, test=test_id):
                    record = text.split(f"## {test_id} · Repeated reachability check", 1)[1].split("\n## ", 1)[0]
                    counts = re.findall(r"Packets: Sent = 4, Received = (\d+), Lost = (\d+)", record)
                    self.assertGreaterEqual(len(counts), 2)
                    self.assertTrue(all(int(got) + int(lost) == 4 for got, lost in counts))
                    self.assertEqual(counts[-1], ("4", "0"))
                    self.assertEqual(summary, " → ".join(f"{got}/4" for got, _ in counts))

    def test_retest_rows_match_their_source(self):
        guides = [*ROOT.glob("labs/*/*/verification.md"), *ROOT.glob("projects/*/verification.md")]
        for guide in guides:
            text = guide.read_text(encoding="utf-8")
            if "Retest on " not in text:
                continue
            code = re.search(r"PTL-\d{4}|PRJ-[A-Z0-9]+", text)[0]
            log = ROOT / "verification/simulator" / f"{code}-SIMULATOR-RESULTS.md"
            record = log.read_text(encoding="utf-8")
            for row in text.splitlines():
                if not row.startswith("|") or "Retest on " not in row:
                    continue
                with self.subTest(guide=str(guide), row=row):
                    self.assertIn(row.replace("**", ""), record.splitlines())
                    if "> nslookup " not in row:
                        continue
                    test_id = re.search(r"POS-\d+", row)[0]
                    capture = record.split(f"## {test_id} · DNS lookup retest", 1)[1]
                    capture = capture.split("\n## ", 1)[0].split("\nLookup 1\n", 1)[1]
                    name, address = re.findall(r"Name:\s+(\S+)\s+Address:\s+([\d.]+)", capture)[-1]
                    self.assertIn(f"`{name}` returned `{address}`", row)
                    count = capture.count("DNS request timed out")
                    expected = re.search(r"after (\d+) DNS timeout", row)
                    self.assertEqual(count, int(expected[1]) if expected else 0)

    def test_coverage_lists_every_lab(self):
        matrix = (ROOT / "docs/coverage-matrix.md").read_text(encoding="utf-8")
        for path in ROOT.glob("labs/*/*/metadata.json"):
            lab = json.loads(path.read_text(encoding="utf-8-sig"))
            if lab["status"]["documentation"] == "reviewed":
                self.assertIn(lab["id"], matrix)

    def test_archived_asset_hashes_match_downloads(self):
        # Some older logs do not include hashes. A missing record is not a pass.
        records = {}
        for metadata in ROOT.glob("labs/*/*/metadata.json"):
            code = json.loads(metadata.read_text(encoding="utf-8-sig"))["id"]
            records[code] = metadata.parent
        for guide in ROOT.glob("projects/*/README.md"):
            match = re.search(r"(PRJ-[A-Z0-9]+)-SIMULATOR-RESULTS.md", guide.read_text(encoding="utf-8"))
            if match:
                records[match[1]] = guide.parent

        for code, directory in records.items():
            log = ROOT / "verification/simulator" / f"{code}-SIMULATOR-RESULTS.md"
            if not log.exists():
                continue
            lines = log.read_text(encoding="utf-8").splitlines()
            for name in ("starter.pkt", "completed.pkt", "topology.png"):
                hashes = [digest.lower() for line in lines if name in line
                          for digest in re.findall(r"\b[0-9a-fA-F]{64}\b", line)]
                with self.subTest(activity=code, asset=name):
                    if not hashes:
                        if code == "PTL-0055" or (code.startswith("PTL-") and int(code[4:]) >= 56):
                            self.fail("Missing asset digest in simulator record")
                        continue
                    actual = hashlib.sha256((directory / "assets" / name).read_bytes()).hexdigest()
                    self.assertEqual(hashes[-1], actual)

    def test_command_pipes_do_not_split_markdown_tables(self):
        for pattern in ("labs/*/*/*.md", "projects/*/*.md", "docs/*.md", "learning-paths/*.md"):
            for path in ROOT.glob(pattern):
                fence = None
                for n, row in enumerate(path.read_text(encoding="utf-8-sig").splitlines(), 1):
                    line = row.strip()
                    if line.startswith(("```", "~~~")):
                        if fence is None:
                            fence = line[:3]
                        elif line.startswith(fence):
                            fence = None
                    if fence or not line.startswith("|"):
                        continue
                    for span in re.findall(r"`([^`]+)`", line):
                        self.assertNotRegex(span, r"(?<!\\)\|", f"Escape command pipe in {path}:{n}")

    def test_visible_prerequisite_ids_match_target(self):
        guides = [*ROOT.glob("labs/*/*/README.md"), *ROOT.glob("projects/*/README.md"),
                  *ROOT.glob("learning-paths/*.md")]
        for guide in guides:
            for label, href in re.findall(r"\[(PTL-\d{4})[^\]]*\]\(([^():]+/README.md)\)",
                                          guide.read_text(encoding="utf-8")):
                with self.subTest(guide=guide.name, label=label, link=href):
                    target = (guide.parent / href).with_name("metadata.json")
                    self.assertEqual(json.loads(target.read_text(encoding="utf-8-sig"))["id"], label)

    def test_reviewed_questions_keep_technical_sources_and_correct_objectives(self):
        base = ROOT / "site/src/content/practice/sets"
        objectives = {"m3-03": "1.3", "m3-04": "1.3", "m4-03": "1.3", "m3-17": "1.5",
                      "m3-19": "1.5.b", "m3-57": "4.3", "m4-57": "4.3", "m4-66": "4.5",
                      "m4-72": "4.5", "m3-78": None, "m3-80": None}
        found = set()
        for file in base.glob("*.json"):
            data = json.loads(file.read_text(encoding="utf-8-sig"))
            for item in data["items"]:
                ident = item["id"]
                if ident in objectives:
                    refs = [ref["objective"] for ref in item.get("objectiveRefs", [])]
                    self.assertEqual(refs, [objectives[ident]] if objectives[ident] else [], ident)
                    found.add(ident)
                if data["track"] in ("network-plus", "ccst") or ident.startswith(("m3-", "m4-")):
                    urls = [data["sources"][key]["url"] for key in item["sourceIds"]]
                    self.assertTrue(any("exam-topics" not in url and "/exams/" not in url for url in urls), ident)
                    if ident == "np3-11":
                        self.assertTrue(any("rfc5424" in url for url in urls))
                    if ident == "np2-01":
                        self.assertFalse(any("iana.org" in url for url in urls))
        self.assertEqual(found, set(objectives))

    def test_starter_observations_do_not_present_clipped_output_as_pass(self):
        for guide in [*ROOT.glob("labs/*/*/verification.md"), *ROOT.glob("projects/*/verification.md")]:
            for row in guide.read_text(encoding="utf-8").splitlines():
                if "NEG-" in row and row.endswith("| PASS |"):
                    cells = re.split(r"(?<!\\)\|", row)
                    if len(cells) == 7:
                        self.assertNotIn(" /  / ", cells[3], f"{guide}: {row}")

    def test_school_app_checks_match_both_activities(self):
        base = ROOT / "projects/school-computer-lab-network"
        guide = (base / "verification.md").read_text(encoding="utf-8")
        log = (ROOT / "verification/simulator/PRJ-SCHOOL-SIMULATOR-RESULTS.md").read_text(encoding="utf-8")
        readings = log.split("### DHCP and DNS", 1)[1].split("### ICMP totals", 1)[0]
        http = [list(map(str.strip, row.split("|")[1:-1])) for row in log.splitlines()
                if row.startswith("| ") and "| `http://" in row]
        self.assertEqual(len(http), 12)
        for label, vlan in (("PC-LabA", "10"), ("PC-LabB", "20")):
            lease = f"10.10.{vlan}.11"
            gateway = f"10.10.{vlan}.1"
            self.assertIn(lease, guide)
            self.assertIn(gateway, guide)
            for stage in ("Completed file", "Repaired starter"):
                record = readings.split("#### " + stage + "\n", 1)[1].split("####", 1)[0]
                renewed = record.split(f"{label} ipconfig /renew\n", 1)[1].split("C:\\>", 1)[0]
                self.assertIn(lease, renewed)
                self.assertIn(gateway + "\n", renewed)
                self.assertRegex(record, re.escape(lease) + r"\s+[0-9A-F.]+\s+--\s+Automatic")
                lookup = record.split(f"{label} nslookup exam.school.local\n", 1)[1].split("C:\\>", 1)[0]
                self.assertRegex(lookup, r"Name:\s+exam\.school\.local\s+Address:\s+10\.10\.30\.10")
            for case in ("Completed", "Repaired starter", "HTTP disabled", "HTTP restored"):
                checks = [row for row in http if row[1:3] == [case, label]]
                expected = ["http://exam.school.local/"]
                if case in ("Completed", "Repaired starter"):
                    expected.insert(0, "http://10.10.30.10/")
                self.assertEqual([row[3].strip("`") for row in checks], expected)
                for row in checks:
                    if case == "HTTP disabled":
                        self.assertEqual(row[4:], ["0", "No body"])
                    else:
                        self.assertIn(f"{row[4]} bytes with SHA-256", log)
                        self.assertEqual(row[5], "Identical to index")
