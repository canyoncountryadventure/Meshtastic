import copy
from datetime import datetime, timedelta, timezone
import unittest
from check_cloudflare import validate_health, validate_ratings


class ProductionChecks(unittest.TestCase):
    def test_health_requires_success_and_recent_execution(self):
        current = datetime.now(timezone.utc)
        data = dict(ok=True, database=True, service='cces-watersheds', mode='production',
                    storage='cloudflare_d1', ingest_enabled=True, alerts_enabled=True, backup_configured=True,
                    scheduler=dict(ok=True, fresh=True, at=current.isoformat()))
        validate_health(data, current)
        for key in ('ok', 'database', 'ingest_enabled', 'alerts_enabled', 'backup_configured'):
            with self.subTest(key=key), self.assertRaises(ValueError):
                validate_health({**data, key: False}, current)
        for seconds in (-361, 121):
            with self.subTest(seconds=seconds), self.assertRaises(ValueError):
                validate_health({**data, 'scheduler': dict(ok=True, fresh=True,
                    at=(current + timedelta(seconds=seconds)).isoformat())}, current)
        with self.assertRaises(ValueError):
            validate_health({**data, 'scheduler': dict(ok=False)}, current)
        with self.assertRaises(ValueError):
            validate_health({**data, 'mode': 'staging'}, current)

    def test_ratings_follow_published_version_and_reject_wrong_source_or_formula(self):
        node = 1949224949
        curve = dict(node_num=node, active=True, curve_version=8, coefficient_a=2,
                     stage_offset_ft=1, exponent_b=2)
        points = [dict(node_num=node, curve_version=8, included=True, stage_ft=h) for h in (1, 3)]
        catalog = dict(ok=True, curves=[curve], points=points)
        row = dict(node_num=node, telemetry_type='mx2001', metrics=dict(water_level_ft=2),
                   discharge_cfs=2, rating_curve_version=8)
        data = dict(ok=True, rating_curves=[curve], rating_curve_points=points, readings=[row])
        self.assertEqual(validate_ratings(data, catalog, node)['version'], 8)
        for change in (dict(telemetry_type='mx2501'), dict(discharge_cfs=3), dict(rating_curve_version=7)):
            invalid = copy.deepcopy(data)
            invalid['readings'][0].update(change)
            with self.subTest(change=change), self.assertRaises(ValueError):
                validate_ratings(invalid, catalog, node)


if __name__ == '__main__':
    unittest.main()
