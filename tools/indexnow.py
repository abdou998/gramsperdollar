#!/usr/bin/env python3
"""Tell IndexNow search engines (Bing, Yandex, Seznam, Naver...) which pages changed recently.
Reads the live sitemap and submits URLs whose <lastmod> is within the last N days (default 3).
Runs in GitHub Actions after a deploy (.github/workflows/indexnow.yml). Key file: public/12ec79d95d238c22cb6d605dc0e91bbc.txt (public by design).
"""
import datetime, json, re, sys, urllib.request
HOST = 'gramsperdollar.com'
KEY = '12ec79d95d238c22cb6d605dc0e91bbc'
days = int(sys.argv[1]) if len(sys.argv) > 1 else 3
cut = (datetime.date.today() - datetime.timedelta(days=days)).isoformat()
idx = urllib.request.urlopen(f'https://{HOST}/sitemap-index.xml').read().decode()
urls = []
for sm in re.findall(r'<loc>([^<]+)</loc>', idx):
    xml = urllib.request.urlopen(sm).read().decode()
    for loc, mod in re.findall(r'<url><loc>([^<]+)</loc>(?:<lastmod>([^<]+)</lastmod>)?', xml):
        if days == 0 or (mod and mod[:10] >= cut):
            urls.append(loc)
if not urls:
    print('nothing changed'); sys.exit(0)
body = json.dumps({'host': HOST, 'key': KEY, 'keyLocation': f'https://{HOST}/{KEY}.txt', 'urlList': urls[:10000]}).encode()
req = urllib.request.Request('https://api.indexnow.org/indexnow', data=body, headers={'Content-Type': 'application/json; charset=utf-8'})
r = urllib.request.urlopen(req)
print(r.status, len(urls), 'urls submitted'); [print(' ', u) for u in urls]
