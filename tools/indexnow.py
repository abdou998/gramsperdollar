#!/usr/bin/env python3
"""Tell IndexNow search engines (Bing, Yandex, Seznam, Naver...) which pages changed recently.
Reads the live sitemap and submits URLs whose <lastmod> is within the last N days (default 3).
Runs in GitHub Actions after a deploy (.github/workflows/indexnow.yml). Key file: public/12ec79d95d238c22cb6d605dc0e91bbc.txt (public by design).
"""
import datetime, json, re, sys, urllib.request
HOST = 'gramsperdollar.com'
KEY = '12ec79d95d238c22cb6d605dc0e91bbc'
UA = {'User-Agent': 'gramsperdollar-indexnow/1.0 (+https://gramsperdollar.com)'}
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers=UA)).read().decode()
days = int(sys.argv[1]) if len(sys.argv) > 1 else 3
cut = (datetime.date.today() - datetime.timedelta(days=days)).isoformat()
# Read the sitemap from the local build (dist/), not the live site: Cloudflare's bot protection blocks CI servers.
import glob, pathlib
urls = []
for sm in sorted(glob.glob(str(pathlib.Path(__file__).resolve().parent.parent / 'dist' / 'sitemap-*.xml'))):
    if sm.endswith('index.xml'): continue
    xml = open(sm).read()
    for loc, mod in re.findall(r'<url><loc>([^<]+)</loc>(?:<lastmod>([^<]+)</lastmod>)?', xml):
        if days == 0 or (mod and mod[:10] >= cut):
            urls.append(loc)
if not urls:
    print('nothing changed'); sys.exit(0)
body = json.dumps({'host': HOST, 'key': KEY, 'keyLocation': f'https://{HOST}/{KEY}.txt', 'urlList': urls[:10000]}).encode()
req = urllib.request.Request('https://api.indexnow.org/indexnow', data=body, headers={'Content-Type': 'application/json; charset=utf-8', **UA})
r = urllib.request.urlopen(req)
print(r.status, len(urls), 'urls submitted'); [print(' ', u) for u in urls]
