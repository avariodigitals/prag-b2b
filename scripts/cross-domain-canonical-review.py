#!/usr/bin/env python3
"""Read matching public shop product pages derived from the captured main sitemap."""
import concurrent.futures
import datetime
import importlib.util
import json
import sys
from pathlib import Path
import urllib.parse

spec = importlib.util.spec_from_file_location('public_review', Path(__file__).with_name('public-site-review.py'))
public_review = importlib.util.module_from_spec(spec)
spec.loader.exec_module(public_review)
baseline = json.load(open(sys.argv[1]))
products = [page for page in baseline['pages'] if urllib.parse.urlsplit(page['url']).path.startswith('/products/') and len(urllib.parse.urlsplit(page['url']).path.strip('/').split('/')) == 3]
def inspect_product(page):
    shop_url = page['url'].replace('https://www.prag.global', 'https://shop.prag.global', 1)
    observed, _ = public_review.inspect(shop_url)
    expected = page['canonicals'][0] if len(page.get('canonicals', [])) == 1 else page['url']
    return {'shop_url': shop_url, 'shop_status': observed.get('status'), 'shop_canonicals': observed.get('canonicals'),
        'main_expected_canonical_from_baseline': expected,
        'matches_main': observed.get('status') == 200 and observed.get('canonicals') == [expected],
        'robots': observed.get('robots'), 'transport_error': observed.get('transport_error')}
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    rows = list(pool.map(inspect_product, products))
report = {'observed_at_utc': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'scope': 'Shop versions of product paths in the captured main sitemap. Public server-rendered canonicals only; no JavaScript, sessions, product edits or Google-selected-canonical check.',
    'summary': {'products': len(rows), 'matching_main_canonical': sum(row['matches_main'] for row in rows),
        'shop_200': sum(row['shop_status'] == 200 for row in rows), 'transport_errors': sum(bool(row['transport_error']) for row in rows)}, 'products': rows}
json.dump(report, open(sys.argv[2], 'w'), indent=2)
print(json.dumps(report['summary']))
