"""Inventory learner references offline. Only --check contacts approved documentation hosts."""
import argparse
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from html import unescape
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.error import HTTPError
from urllib.parse import urldefrag, urlparse
from urllib.request import build_opener, HTTPRedirectHandler, Request

ROOT = Path(__file__).resolve().parents[1]
HOSTS = set("""
1.ieee802.org bind9.readthedocs.io datatracker.ietf.org developer.hashicorp.com
docs.ansible.com docs.kernel.org doi.org genai.owasp.org git-scm.com learn.microsoft.com
learningcontent.cisco.com learningnetwork.cisco.com man7.org nginx.org nvlpubs.nist.gov
sre.google tiaonline.org www.cisco.com www.iana.org www.ieee802.org www.iso.org
www.itl.nist.gov www.nist.gov www.pcisecuritystandards.org www.rfc-editor.org
www.wi-fi.org www.wireshark.org yaml.org csrc.nist.gov www.netacad.com
creativecommons.org developer.mozilla.org global.ihs.com openfontlicense.org opensource.org
owasp.org policies.google.com privacy.gov.ph skillsforall.com standards.ieee.org support.google.com
tools.ietf.org www.ciscopress.com www.cloudflare.com www.iec.ch www.ietf.org
www.thefoa.org developers.cloudflare.com
community.owasp.org physics.nist.gov www.flukenetworks.com
""".split())


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.main = False
        self.links = set()

    def handle_starttag(self, tag, attrs):
        if tag == "main":
            self.main = True
        if self.main and tag == "a":
            url = dict(attrs).get("href") or ""
            if url.startswith(("https://", "http://")):
                self.links.add(urldefrag(url).url)

    def handle_endtag(self, tag):
        if tag == "main":
            self.main = False


def inventory(dist, sets):
    pages = defaultdict(set)
    for path in sorted(dist.rglob("*.html")):
        parser = Links()
        parser.feed(path.read_text(encoding="utf-8"))
        for url in parser.links:
            if urlparse(url).hostname not in ("netwaypoint.com", "github.com"):
                pages[url].add("/" + path.relative_to(dist).as_posix().removesuffix("index.html"))
    # The browser runner loads its answer sources from JSON after grading.
    for path in sorted(sets.glob("*.json")):
        data = json.loads(path.read_text(encoding="utf-8-sig"))
        if data["status"] == "published":
            for source in data["sources"].values():
                pages[urldefrag(source["url"]).url].add("/practice/sets/" + data["slug"] + "/")
    return pages


def approved(url):
    parsed = urlparse(url)
    return parsed.scheme == "https" and parsed.netloc.lower() in HOSTS


class DocumentationRedirects(HTTPRedirectHandler):
    max_redirections = 5

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not approved(newurl):
            raise HTTPError(newurl, code, "Redirect outside approved hosts", headers, fp)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def classify(code, title):
    if code in (404, 410):
        return "missing"
    if code == 429:
        return "throttled"
    if code in (401, 403):
        return "access-check"
    if 300 <= code < 400:
        return "redirect-review"
    if not 200 <= code < 300:
        return "temporary" if code >= 500 or code in (408, 0) else "http-error"
    if re.search(r"retire(?:d|ment)|end.of.life (?:notice|announcement)", title, re.I):
        return "retired"
    if re.search(r"page not found|404 not found|access denied|just a moment|captcha|IEEE SA - IEEE SA -", title, re.I):
        return "title-review"
    return "ok"


def check(url):
    if not approved(url):
        return {"result": "outside-allowlist"}
    try:
        req = Request(url, headers={"User-Agent": "NetWaypoint reference check (+https://netwaypoint.com/contact/)"})
        with build_opener(DocumentationRedirects()).open(req, timeout=12) as response:
            title = ""
            if "html" in response.headers.get_content_type():
                html = response.read(131072).decode("utf-8", errors="replace")
                match = re.search(r"<title\b[^>]*>(.*?)</title>", html, re.S | re.I)
                if match:
                    title = " ".join(unescape(match[1]).split())[:300]
            return {"result": classify(response.status, title), "status": response.status,
                    "destination": response.url, "title": title}
    except HTTPError as exc:
        with exc:
            return {"result": classify(exc.code, ""), "status": exc.code, "destination": exc.url}
    except (OSError, ValueError) as exc:
        return {"result": "temporary", "error": str(exc)[:300]}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dist", type=Path, default=ROOT / "site/dist")
    parser.add_argument("--out", type=Path, default=ROOT / "tmp/references.json")
    parser.add_argument("--check", action="store_true", help="Check HTTPS references, following approved redirects")
    args = parser.parse_args()
    if not (args.dist / "index.html").is_file():
        parser.error("Build site/ before generating the report")
    pages = inventory(args.dist, ROOT / "site/src/content/practice/sets")
    urls = sorted(pages)
    report = [{"url": url, "pages": sorted(pages[url]), "result": "unchecked"} for url in urls]
    if args.check:
        with ThreadPoolExecutor(max_workers=3) as pool:
            for entry, outcome in zip(report, pool.map(check, urls)):
                entry.update(outcome)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"{len(report)} destinations in {args.out}")
    print(dict(Counter(entry["result"] for entry in report)))


if __name__ == "__main__":
    main()
