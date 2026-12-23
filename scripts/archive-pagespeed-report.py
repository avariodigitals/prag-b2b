"""Archive selected public PageSpeed evidence without query strings or identifiers.

Usage: python3 scripts/archive-pagespeed-report.py /tmp/report.html docs/evidence/report
Input is a downloaded public pagespeed.web.dev analysis report, not browser state.
"""
import argparse
import base64
import datetime
import json
import re
from pathlib import Path

AUDITS = [
    'first-contentful-paint', 'largest-contentful-paint', 'total-blocking-time',
    'cumulative-layout-shift', 'speed-index', 'server-response-time',
    'errors-in-console', 'inspector-issues', 'color-contrast', 'link-text',
    'identical-links-same-purpose', 'unused-javascript', 'long-tasks',
    'render-blocking-insight', 'cache-insight', 'legacy-javascript-insight',
    'lcp-discovery-insight', 'network-dependency-tree-insight',
]


def sanitise(value):
    if isinstance(value, str):
        value = re.sub(r'https?://[^\s\"<>]+', lambda m: m.group(0).split('?')[0].split('#')[0], value)
        return re.sub(r'(/signals/config/)\d+', r'\1[public-id-omitted]', value)
    if isinstance(value, list):
        return [sanitise(item) for item in value]
    if isinstance(value, dict):
        return {key: sanitise(item) for key, item in value.items()}
    return value


def extract_reports(html):
    reports = []

    def walk(value):
        if isinstance(value, str) and 'fetchTime' in value and 'lighthouseVersion' in value:
            try:
                report = json.loads(value)
                if isinstance(report, dict) and 'audits' in report:
                    reports.append(report)
            except ValueError:
                pass
        elif isinstance(value, list):
            for item in value:
                walk(item)

    for match in re.finditer(r'data:\[', html):
        try:
            data, _ = json.JSONDecoder().raw_decode(html, match.start() + 5)
            walk(data)
        except ValueError:
            continue
    return reports


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('html')
    parser.add_argument('directory')
    args = parser.parse_args()
    reports = extract_reports(Path(args.html).read_text())
    if not reports:
        raise SystemExit('No completed Lighthouse data found; no score inferred.')
    directory = Path(args.directory)
    directory.mkdir(parents=True, exist_ok=True)
    for report in reports:
        device = report['configSettings']['formFactor']
        if device not in ['mobile', 'desktop']:
            continue
        archive = {
            'archived_at_utc': datetime.datetime.now(datetime.timezone.utc).isoformat(),
            'source': 'Completed Google PageSpeed public report; selected Lighthouse fields',
            'fetchTime': report['fetchTime'], 'requestedUrl': report['requestedUrl'],
            'finalUrl': report.get('finalUrl'), 'lighthouseVersion': report['lighthouseVersion'],
            'configSettings': report['configSettings'], 'environment': report['environment'],
            'runWarnings': report.get('runWarnings', []),
            'scores': {key: round(value['score'] * 100) for key, value in report['categories'].items() if value.get('score') is not None},
            'audits': {key: report['audits'][key] for key in AUDITS if key in report['audits']},
            'limitations': 'One initial homepage load per device. Not a full-site console or interaction audit. Query strings, fragments and public pixel IDs omitted. Field metrics are recorded separately.',
        }
        (directory / f'{device}-lighthouse.json').write_text(json.dumps(sanitise(archive), indent=2))
        screenshot = report['audits'].get('final-screenshot', {}).get('details', {}).get('data', '')
        if screenshot.startswith('data:image/jpeg;base64,'):
            (directory / f'{device}-page.jpg').write_bytes(base64.b64decode(screenshot.split(',', 1)[1]))
        print(json.dumps({'device': device, 'scores': archive['scores'], 'console_records': len(archive['audits']['errors-in-console']['details']['items'])}))


if __name__ == '__main__':
    main()
