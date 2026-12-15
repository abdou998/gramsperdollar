#!/usr/bin/env python3
"""Fail if a rule in public/_redirects points away from a page the site actually builds.

Cloudflare applies _redirects before serving files, so a stale rule silently hides a real page (it happened to
/cheapest-protein/california for 7 weeks). Run after `npx astro build`; the IndexNow Action does.
"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
bad = []
for line in (ROOT / "public" / "_redirects").read_text().splitlines():
    if not line.strip() or line.lstrip().startswith("#"):
        continue
    src = line.split()[0].rstrip("/")
    if (ROOT / "dist" / f"{src.lstrip('/')}.html").exists() or (ROOT / "dist" / src.lstrip("/") / "index.html").exists():
        bad.append(line)
if bad:
    print("These redirects hide pages the site builds (delete them from public/_redirects):\n  " + "\n  ".join(bad))
    sys.exit(1)
print("redirects ok")
