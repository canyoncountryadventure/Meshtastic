-- Radio replacement only: preserve original observations and rating coefficients.
UPDATE creek_stations SET station_name='Mill Creek',waterbody='Power Dam',
 rating_curve=(SELECT rating_curve FROM creek_stations WHERE node_num=1683604927),
 station_type='creek',enabled=1 WHERE node_num=1252758033;
UPDATE creek_stations SET station_name='Mill Creek (retired radio)',station_type='archive',enabled=0 WHERE node_num=1683604927;
INSERT OR IGNORE INTO archived_rating_points(node_num,curve_version,measurement_date,measurement_time_local,stage_ft,observed_discharge_cfs,final_discharge_cfs,point_type,included,notes)
 SELECT 1252758033,curve_version,measurement_date,measurement_time_local,stage_ft,observed_discharge_cfs,final_discharge_cfs,point_type,included,notes FROM archived_rating_points WHERE node_num=1683604927;
INSERT OR IGNORE INTO qaqc_settings(node_num,series_key,enabled,checks,sigma,sensitivity,updated_at)
 SELECT 1252758033,series_key,enabled,checks,sigma,sensitivity,updated_at FROM qaqc_settings WHERE node_num=1683604927;
UPDATE alert_rules SET node_num=1252758033,station_name='Mill Creek' WHERE node_num=1683604927;
