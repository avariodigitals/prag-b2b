#!/usr/bin/env python3
"""Trace the public static redirect manifest without sessions, form posts or JS."""
import concurrent.futures
import datetime
import json
import sys
import urllib.error
import urllib.parse
import urllib.request
from html.parser import HTMLParser

ORIGIN = 'https://www.prag.global'
ALLOWED_HOSTS = {'www.prag.global', 'prag.global', 'shop.prag.global'}
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None
class Canonical(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = []
    def handle_starttag(self, tag, attrs):
        data = dict(attrs)
        if tag == 'link' and 'canonical' in data.get('rel', '').split():
            self.urls.append(data.get('href', ''))

def trace(case):
    current = case['url']
    hops, visited = [], set()
    result = {**case, 'hops': hops}
    opener = urllib.request.build_opener(NoRedirect())
    for _ in range(8):
        if current in visited:
            result['loop'] = True
            break
        visited.add(current)
        if urllib.parse.urlsplit(current).hostname not in ALLOWED_HOSTS:
            result['external_destination_not_requested'] = current
            break
        try:
            request = urllib.request.Request(current, headers={'User-Agent': 'PRAG-Public-Redirect-Review/1.0'})
            try:
                response = opener.open(request, timeout=25)
            except urllib.error.HTTPError as error:
                response = error
            with response:
                hop = {'url': current, 'status': response.code}
                hops.append(hop)
                if response.code in [301, 302, 303, 307, 308] and response.headers.get('Location'):
                    current = urllib.parse.urljoin(current, response.headers['Location'])
                    hop['location'] = current
                    continue
                result['final_url'] = current
                result['final_status'] = response.code
                if response.code == 200 and 'text/html' in response.headers.get('Content-Type', ''):
                    parser = Canonical()
                    parser.feed(response.read().decode('utf-8', errors='replace'))
                    result['canonicals'] = parser.urls
                break
        except Exception as error:
            result['transport_error'] = type(error).__name__
            break
    result['redirect_count'] = sum(h['status'] in [301, 302, 303, 307, 308] for h in hops)
    if case['kind'] == 'retired':
        result['matches_expectation'] = result.get('final_status') == 410 and result['redirect_count'] == 0
    elif case['kind'] == 'legacy':
        expected = urllib.parse.urljoin(ORIGIN, case['destination']).rstrip('/')
        final = urllib.parse.urlsplit(result.get('final_url', ''))
        clean = urllib.parse.urlunsplit((final.scheme, final.netloc, final.path.rstrip('/'), '', ''))
        result['matches_expectation'] = result.get('final_status') == 200 and clean == expected and result['redirect_count'] == 1
    elif case['kind'] == 'query-preservation':
        result['query_preserved'] = urllib.parse.parse_qs(urllib.parse.urlsplit(result.get('final_url', '')).query).get('utm_source') == ['prag_review_test']
    return result

manifest = json.load(open(sys.argv[1]))
cases = []
for entry in manifest['redirects']:
    if ':' in entry['source']:
        continue
    for suffix in ['', '/']:
        cases.append({'kind': 'legacy', 'url': ORIGIN + entry['source'] + suffix, 'destination': entry['destination']})
for path in manifest['retired']:
    for suffix in ['', '/']:
        cases.append({'kind': 'retired', 'url': ORIGIN + path + suffix})
for path in ['/contact-us', '/checkout', '/cart', '/my-account']:
    cases.append({'kind': 'query-preservation', 'url': ORIGIN + path + '?utm_source=prag_review_test'})
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    results = list(pool.map(trace, cases))
report = {'observed_at_utc': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'scope': '160 static manifest redirects and 12 intentionally retired URLs, each with/without slash; four synthetic query probes. Dynamic rules and arbitrary historical URLs excluded. GET only, no JavaScript or sessions.',
    'cases': results,
    'summary': {'cases': len(results), 'legacy_one_hop_expected_200': sum(r.get('matches_expectation', False) for r in results if r['kind'] == 'legacy'),
        'retired_expected_410': sum(r.get('matches_expectation', False) for r in results if r['kind'] == 'retired'),
        'transport_errors': sum('transport_error' in r for r in results),
        'loops': sum(r.get('loop', False) for r in results),
        'query_preserved': sum(r.get('query_preserved', False) for r in results if r['kind'] == 'query-preservation')}}
json.dump(report, open(sys.argv[2], 'w'), indent=2)
print(json.dumps(report['summary']))
