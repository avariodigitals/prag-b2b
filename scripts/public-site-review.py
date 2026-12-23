"""Read-only public baseline; no credentials, cookies, form submissions or query strings.

Usage: python3 scripts/public-site-review.py --output /tmp/prag-public-review.json
Timings are client observations, not CrUX or origin-only server timings.
"""
import argparse
import concurrent.futures
import datetime
import json
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from collections import Counter
from html.parser import HTMLParser

ORIGIN = 'https://www.prag.global'


def public_url(url):
    parts = urllib.parse.urlsplit(url)
    return urllib.parse.urlunsplit((parts.scheme, parts.netloc, parts.path, '', ''))


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.canonicals, self.links, self.schemas = [], set(), []
        self.title, self.description, self.robots = '', '', ''
        self.in_title, self.in_schema, self.schema_text = False, False, ''

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'title':
            self.in_title = True
        if tag == 'link' and 'canonical' in a.get('rel', '').split():
            self.canonicals.append(public_url(a.get('href', '')))
        if tag == 'meta' and a.get('name') == 'description':
            self.description = a.get('content', '')
        if tag == 'meta' and a.get('name') == 'robots':
            self.robots = a.get('content', '')
        if tag == 'a' and a.get('href'):
            self.links.add(a['href'])
        if tag == 'script' and a.get('type') == 'application/ld+json':
            self.in_schema, self.schema_text = True, ''

    def handle_data(self, data):
        if self.in_title:
            self.title += data
        if self.in_schema:
            self.schema_text += data

    def handle_endtag(self, tag):
        if tag == 'title':
            self.in_title = False
        if tag == 'script' and self.in_schema:
            try:
                data = json.loads(self.schema_text)
                self.schemas.append({'valid_json': True, 'type': data.get('@type') if isinstance(data, dict) else 'array'})
            except ValueError:
                self.schemas.append({'valid_json': False})
            self.in_schema = False


def fetch(url):
    start = time.monotonic()
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'PRAG-Public-Technical-Review/1.0'})
        with urllib.request.urlopen(req, timeout=25) as res:
            elapsed = round(time.monotonic() - start, 3)
            body = res.read().decode('utf-8', errors='replace')
            return {'url': public_url(url), 'status': res.status, 'final_url': public_url(res.url),
                    'seconds_to_headers': elapsed, 'cache': res.headers.get('x-vercel-cache'),
                    'cache_control': res.headers.get('cache-control'),
                    'x_robots_tag': res.headers.get('x-robots-tag'), 'body': body}
    except urllib.error.HTTPError as exc:
        return {'url': public_url(url), 'status': exc.code}
    except Exception as exc:
        return {'url': public_url(url), 'status': None, 'transport_error': type(exc).__name__}


def inspect(url):
    result = fetch(url)
    body = result.pop('body', '')
    page = Page()
    page.feed(body)
    result.update(title=page.title.strip(), description=page.description,
                  canonicals=page.canonicals, robots=page.robots, schemas=page.schemas)
    links = set()
    for href in page.links:
        absolute = public_url(urllib.parse.urljoin(url, href))
        if urllib.parse.urlsplit(absolute).netloc == 'www.prag.global' and not urllib.parse.urlsplit(absolute).path.startswith('/api/'):
            links.add(absolute)
    return result, links


def main():
    args = argparse.ArgumentParser()
    args.add_argument('--output', required=True)
    options = args.parse_args()
    sitemap = fetch(ORIGIN + '/sitemap.xml')
    xml = sitemap.pop('body', '')
    if sitemap.get('status') != 200:
        raise SystemExit('Sitemap unavailable; baseline not written.')
    urls = sorted({public_url(node.text) for node in ET.fromstring(xml).iter() if node.tag.endswith('}loc') and node.text})
    if not urls or any(urllib.parse.urlsplit(url).netloc != 'www.prag.global' for url in urls):
        raise SystemExit('Unexpected sitemap origins or empty sitemap; review manually.')
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        pairs = list(pool.map(inspect, urls))
        pages = [pair[0] for pair in pairs]
        extra = sorted(set().union(*(pair[1] for pair in pairs)) - set(urls))
        linked_pages = [pair[0] for pair in pool.map(inspect, extra)]
    duplicates = {}
    for field in ['title', 'description']:
        counts = Counter(p[field] for p in pages if p[field])
        duplicates[field] = [{'value': value, 'urls': [p['url'] for p in pages if p[field] == value]} for value, count in counts.items() if count > 1]
    report = {'observed_at_utc': datetime.datetime.now(datetime.timezone.utc).isoformat(),
              'scope': 'Public sitemap and same-origin anchor destinations. No JavaScript execution. Not a security clearance, accessibility certification or field-performance assessment.',
              'timing_note': 'Single requests including DNS, TLS and network latency; not isolated server processing time.',
              'sitemap': sitemap, 'sitemap_count': len(urls), 'pages': pages,
              'additional_link_destinations': linked_pages, 'duplicates': duplicates}
    with open(options.output, 'w') as handle:
        json.dump(report, handle, indent=2)
    print(json.dumps({'sitemap_urls': len(urls), 'status_counts': dict(Counter(str(p['status']) for p in pages)),
                      'additional_link_destinations': len(linked_pages),
                      'broken_destinations': sum(p['status'] in [404, 410] or (p['status'] or 0) >= 500 for p in linked_pages),
                      'transport_errors': sum(p['status'] is None for p in pages + linked_pages),
                      'duplicate_title_groups': len(duplicates['title']),
                      'duplicate_description_groups': len(duplicates['description'])}))


if __name__ == '__main__':
    main()
