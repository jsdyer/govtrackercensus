"""Publish a compact comparison index from the already archived observations."""
from collections import Counter
import gzip
from hashlib import sha256
from html import escape
import json
from urllib.parse import urlencode


def compact(row):
    item = {key: row[key] for key in ('id', 'title', 'url', 'jurisdiction', 'status')}
    if row['status'] == 'ok':
        item.update({k:row[k] for k in ('checked_at','final_url') if k in row})
        item.update(service=sorted(set(row['services'])),
                    domain=sorted(set(row['third_party_domains'])),
                    cookie=sorted({c['name'] for c in row['cookies']}))
    return item


def series(root, history):
    captures = []
    for entry in sorted(history, key=lambda h: h['captured_at']):
        raw = gzip.decompress((root / entry['file']).read_bytes())
        if sha256(raw).hexdigest() != entry['sha256']:
            raise ValueError('Capture checksum mismatch')
        data = json.loads(raw)
        stamp = data['captured_at']
        if stamp != entry['captured_at'] or (captures and captures[-1]['date'] >= stamp):
            raise ValueError('Ambiguous archive date')
        captures.append(dict(date=stamp, method=data.get('method_version'),
                             signatures=data.get('classification_version'),
                             rows=[compact(row) for row in data['records']]))
    return captures


def publish(root, stage, history, base):
    captures = series(root, history)
    latest = captures[-1]
    ok = [r for r in latest['rows'] if r['status'] == 'ok']
    counts = Counter(s for row in ok for s in row['service'])
    summary = (f'{len(captures):,} saved captures. On {latest["date"][:10]}, '
               f'{len(ok)} of {len(latest["rows"])} homepages could be checked.')
    rows = []
    for name, count in counts.most_common():
        url = '#' + urlencode(dict(kind='service', value=name))
        rows.append(f'<tr><th scope="row"><a href="{escape(url)}">{escape(name)}</a></th>'
                    f'<td>{count} of {len(ok)}</td></tr>')
    directory = stage / 'history'
    page = directory / 'index.html'
    content = page.read_text().replace('<!-- overview -->', summary)
    content = content.replace('<!-- services -->', ''.join(rows) or
                              '<tr><td colspan="2">No recognized matches in this capture.</td></tr>')
    # Embed once so the controls and the static summary always describe the same build.
    payload = json.dumps(captures, separators=(',', ':')).replace('<', r'\u003c')
    (directory/'visits.json').write_text(payload)
    page.write_text(content.replace('<!-- series -->', payload))
    (stage/'sitemap.xml').write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + ''.join(f'  <url><loc>{base}{path}</loc></url>\n' for path in ('', 'history/', 'performance/'))
        + '</urlset>\n')
