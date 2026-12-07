-- Keep the previously saved Mill Creek rescue interval on its replacement radio.
UPDATE mesh_gateway_config SET version=version+1,updated_at=CURRENT_TIMESTAMP
 WHERE gateway_id='heltec-moab' AND EXISTS(SELECT 1 FROM mesh_gateway_dm_overrides WHERE node_num=1683604927);
INSERT INTO mesh_gateway_dm_overrides(node_num,enabled,interval_minutes,updated_at)
 SELECT 1252758033,enabled,interval_minutes,CURRENT_TIMESTAMP FROM mesh_gateway_dm_overrides WHERE node_num=1683604927
 ON CONFLICT(node_num) DO UPDATE SET enabled=excluded.enabled,interval_minutes=excluded.interval_minutes,updated_at=excluded.updated_at;
DELETE FROM mesh_gateway_dm_overrides WHERE node_num=1683604927;
