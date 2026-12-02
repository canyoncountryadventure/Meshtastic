"""Read-only production checks for the native watershed service."""
import argparse
from datetime import datetime, timezone
import json
import math
import urllib.parse
import urllib.request

ORIGIN = 'https://cces-watersheds.raspy-lake-a7f4.workers.dev'


def require(condition, message):
    if not condition:
        raise ValueError(message)


def validate_health(data, current=None):
    require(data.get('ok') is True and data.get('database') is True, 'Database or service unhealthy')
    require(data.get('service') == 'cces-watersheds' and data.get('mode') == 'production'
            and data.get('storage') == 'cloudflare_d1', 'Wrong service or deployment mode')
    for key in ('ingest_enabled', 'alerts_enabled', 'backup_configured'):
        require(data.get(key) is True, key + ' is disabled')
    scheduler = data.get('scheduler') or {}
    require(scheduler.get('ok') is True and scheduler.get('fresh') is True, 'Scheduler failed or stopped')
    at = datetime.fromisoformat(scheduler.get('at', '').replace('Z', '+00:00'))
    age = ((current or datetime.now(timezone.utc)) - at).total_seconds()
    require(-60 <= age <= 300, 'Scheduler timestamp is stale or in the future')


def validate_ratings(data, catalog, node):
    require(data.get('ok') is True and catalog.get('ok') is True, 'Rating endpoint failed')
    curves = [c for c in catalog['curves'] if int(c['node_num']) == node]
    require(len(curves) == 1, 'Expected one active curve')
    curve = curves[0]
    require(curve.get('active') is True and int(curve['curve_version']) > 0, 'Inactive or unversioned curve')
    require(all(math.isfinite(float(curve[k])) for k in ('coefficient_a', 'stage_offset_ft', 'exponent_b')),
            'Invalid rating coefficients')
    require(curve['coefficient_a'] > 0 and curve['exponent_b'] > 0, 'Invalid rating coefficients')
    require(next((c for c in data['rating_curves'] if int(c['node_num']) == node), None) == curve,
            'Readings and catalog disagree')
    points = [p for p in catalog['points'] if int(p['node_num']) == node and p.get('included')]
    require(len(points) >= 2, 'Active rating points are missing')
    require(all(int(p['curve_version']) == int(curve['curve_version']) for p in points), 'Mixed rating versions')
    require(data['rating_curve_points'] == catalog['points'], 'Rating points differ between endpoints')
    rated = []
    for row in data['readings']:
        require(int(row['node_num']) == node, 'Unexpected station in response')
        if row.get('discharge_cfs') is None:
            continue
        require(row['telemetry_type'] in ('mx2001', 'water_distance'), 'Wrong instrument used for discharge')
        stage = float(row['metrics']['water_level_ft'])
        expected = curve['coefficient_a'] * max(0, stage - curve['stage_offset_ft']) ** curve['exponent_b']
        require(math.isfinite(expected) and abs(row['discharge_cfs'] - expected) < 0.00051, 'Discharge formula mismatch')
        require(int(row['rating_curve_version']) == int(curve['curve_version']), 'Reading uses old curve')
        rated.append(row)
    require(rated, 'No discharge readings available for verification')
    return {'node': node, 'version': curve['curve_version'], 'points': len(points), 'readings_checked': len(rated)}


def get(path, **params):
    url = ORIGIN + path + ('?' + urllib.parse.urlencode(params) if params else '')
    request = urllib.request.Request(url, headers={'User-Agent': 'CCES-Cloudflare-Health/2.0', 'Cache-Control': 'no-cache'})
    with urllib.request.urlopen(request, timeout=60) as response:
        return json.load(response)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--ratings', action='store_true')
    args = parser.parse_args()
    validate_health(get('/health'))
    print('Production D1, ingestion, alerts, backup and recent scheduler execution verified.', flush=True)
    if args.ratings:
        for node, hours in ((1949224949, 48), (1683604927, 48), (1695962694, 1440)):
            catalog = get('/api/rating-curves', node=node)
            data = get('/api/readings', node=node, hours=hours, limit=100)
            print(json.dumps(validate_ratings(data, catalog, node)), flush=True)


if __name__ == '__main__':
    main()
