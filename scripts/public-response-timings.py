#!/usr/bin/env python3
"""Read-only public response samples. No cookies, authentication or query strings."""
import datetime
import json
import statistics
import subprocess
import tempfile
from pathlib import Path

URLS = ['https://www.prag.global/', 'https://shop.prag.global/']
ALLOWED_HEADERS = {'cache-control', 'age', 'server', 'x-vercel-cache', 'x-nextjs-cache', 'content-type'}
report = {
    'captured_at_utc': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'method': 'Three independent curl GETs per public homepage from this workstation; no cookies or authenticated session.',
    'limitations': ['Not a mobile emulation or real-user p75 measurement.',
        'TTFB includes DNS, connection and TLS. Response wait subtracts pretransfer but still includes network latency.',
        'These samples do not isolate server CPU or origin execution and cannot replace the field baseline.'],
    'pages': [],
}
for url in URLS:
    samples = []
    for run in range(1, 4):
        with tempfile.NamedTemporaryFile() as headers_file:
            completed = subprocess.run(['curl', '--silent', '--show-error', '--location', '--max-redirs', '3',
                '--max-time', '40', '--output', '/dev/null', '--dump-header', headers_file.name,
                '--write-out', '%{json}', url], text=True, capture_output=True)
            if completed.returncode:
                samples.append({'run': run, 'success': False, 'curl_exit': completed.returncode})
                continue
            measured = json.loads(completed.stdout)
            selected = {}
            for line in Path(headers_file.name).read_text().splitlines():
                if line.startswith('HTTP/'):
                    selected = {}
                if ':' in line:
                    name, value = line.split(':', 1)
                    if name.lower() in ALLOWED_HEADERS:
                        selected[name.lower()] = value.strip()
            timing = {name: measured[name] for name in ['time_namelookup', 'time_connect', 'time_appconnect', 'time_pretransfer', 'time_starttransfer', 'time_total']}
            samples.append({'run': run, 'success': True, 'status': measured['http_code'],
                'redirects': measured['num_redirects'], 'bytes': measured['size_download'],
                'timing_seconds': timing, 'response_wait_seconds': round(measured['time_starttransfer'] - measured['time_pretransfer'], 6),
                'headers': selected})
    good = [s for s in samples if s['success'] and s['status'] == 200]
    report['pages'].append({'url': url, 'samples': samples,
        'median_ttfb_seconds': statistics.median(s['timing_seconds']['time_starttransfer'] for s in good) if len(good) == 3 else None,
        'median_response_wait_seconds': statistics.median(s['response_wait_seconds'] for s in good) if len(good) == 3 else None})
print(json.dumps(report, indent=2))
