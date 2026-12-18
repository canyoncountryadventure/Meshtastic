CREATE TABLE fishlake_operations (
 gateway_id TEXT PRIMARY KEY CHECK(gateway_id='heltec-fishlake'),
 client_id TEXT NOT NULL, station_id TEXT NOT NULL,
 node_num INTEGER NOT NULL CHECK(node_num=3257761772), notifications_enabled INTEGER NOT NULL DEFAULT 0,
 recipient TEXT NOT NULL, offline_minutes INTEGER NOT NULL DEFAULT 15,
 gateway_offline_minutes INTEGER NOT NULL DEFAULT 15, force_poll_revision INTEGER NOT NULL DEFAULT 0, force_poll_requested_at TEXT
, station_offline_email INTEGER NOT NULL DEFAULT 0 CHECK(station_offline_email IN (0,1)), gateway_offline_email INTEGER NOT NULL DEFAULT 0 CHECK(gateway_offline_email IN (0,1)), station_email_since TEXT, gateway_email_since TEXT);
CREATE TABLE fishlake_sentinel_config (
 gateway_id TEXT PRIMARY KEY CHECK(gateway_id='heltec-fishlake'),
 revision INTEGER NOT NULL DEFAULT 1 CHECK(revision>0),
 poll_enabled INTEGER NOT NULL DEFAULT 1 CHECK(poll_enabled IN (0,1)),
 poll_minutes INTEGER NOT NULL DEFAULT 5 CHECK(poll_minutes IN (5,10,15,30,60)),
 reboot_hours INTEGER NOT NULL DEFAULT 0 CHECK(reboot_hours IN (0,12,24,168)),
 verbose INTEGER NOT NULL DEFAULT 0 CHECK(verbose IN (0,1)),
 ota_enabled INTEGER NOT NULL DEFAULT 0 CHECK(ota_enabled IN (0,1)),
 ota_version TEXT, ota_url TEXT, ota_sha256 TEXT
);
CREATE TABLE fishlake_sentinel_health (
 gateway_id TEXT PRIMARY KEY CHECK(gateway_id='heltec-fishlake'), received_at TEXT NOT NULL, body TEXT NOT NULL CHECK(json_valid(body))
);
CREATE TABLE fishlake_events (
 id INTEGER PRIMARY KEY, gateway_id TEXT NOT NULL CHECK(gateway_id='heltec-fishlake'),
 station_id TEXT NOT NULL, node_num INTEGER NOT NULL CHECK(node_num=3257761772),
 packet_id INTEGER NOT NULL, seq INTEGER NOT NULL, up_ms INTEGER NOT NULL,
 state TEXT NOT NULL CHECK(state IN ('ALARM','NORMAL','UNKNOWN')), reason TEXT NOT NULL,
 observed_at TEXT NOT NULL, received_at TEXT NOT NULL, payload TEXT NOT NULL,
 UNIQUE(node_num,packet_id,up_ms,seq)
);
CREATE TABLE fishlake_alerts (
 id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK(kind IN ('alarm','station-offline','gateway-offline')),
 opened_at TEXT NOT NULL, closed_at TEXT, sent_at TEXT, recovery_sent_at TEXT,
 delivery_error TEXT, claim_until TEXT
);
CREATE TABLE fishlake_actions (
 id TEXT PRIMARY KEY, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 actor TEXT NOT NULL, action TEXT NOT NULL, detail TEXT NOT NULL
);
CREATE TABLE fishlake_releases (
 id TEXT PRIMARY KEY, version TEXT NOT NULL UNIQUE, url TEXT NOT NULL,
 sha256 TEXT NOT NULL, size_bytes INTEGER NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE fishlake_pump_readings(id TEXT PRIMARY KEY,station_id TEXT NOT NULL,client_id TEXT NOT NULL,received_at TEXT NOT NULL,observed_at TEXT NOT NULL,pump_telemetry TEXT NOT NULL CHECK(json_valid(pump_telemetry)),level REAL,battery REAL,note TEXT,measurements_json TEXT);
CREATE TABLE fishlake_email_subscribers (client_id TEXT NOT NULL,email TEXT NOT NULL COLLATE NOCASE,active INTEGER NOT NULL DEFAULT 1 CHECK(active IN(0,1)),created_at TEXT NOT NULL,updated_at TEXT NOT NULL,active_since TEXT NOT NULL, alert_mask INTEGER NOT NULL DEFAULT 0 CHECK(alert_mask BETWEEN 0 AND 15), pump_alert_mask INTEGER NOT NULL DEFAULT 0 CHECK(pump_alert_mask BETWEEN 0 AND 7),PRIMARY KEY(client_id,email));
CREATE TABLE fishlake_subscriber_deliveries (id TEXT PRIMARY KEY,alert_id TEXT NOT NULL,client_id TEXT NOT NULL,email TEXT NOT NULL COLLATE NOCASE,phase TEXT NOT NULL CHECK(phase IN('alarm','restored')),created_at TEXT NOT NULL,sent_at TEXT,claim_until TEXT,error TEXT,attempts INTEGER NOT NULL DEFAULT 0,cancelled_at TEXT,UNIQUE(alert_id,client_id,email,phase));
CREATE TABLE fishlake_node_replacement (gateway_id TEXT PRIMARY KEY, desired_node INTEGER NOT NULL CHECK(desired_node BETWEEN 4 AND 4294967294), requested_at TEXT NOT NULL, requested_by TEXT NOT NULL);
CREATE TABLE fishlake_commissioning_plan(gateway_id TEXT PRIMARY KEY CHECK(gateway_id='heltec-fishlake'),revision INTEGER NOT NULL CHECK(revision>0),body TEXT NOT NULL CHECK(json_valid(body)),updated_at TEXT NOT NULL,updated_by TEXT NOT NULL);
CREATE TABLE fishlake_registry_issued (revision INTEGER PRIMARY KEY, node_num INTEGER, alarm_poll INTEGER NOT NULL, alarm_minutes INTEGER NOT NULL, pump_poll INTEGER NOT NULL, pump_minutes INTEGER NOT NULL, issued_at TEXT NOT NULL);
CREATE TABLE fishlake_registry_applied (gateway_id TEXT PRIMARY KEY, revision INTEGER NOT NULL, node_num INTEGER, applied_at TEXT NOT NULL, node_since TEXT, protocol INTEGER NOT NULL);
CREATE TABLE fishlake_dynamic_events (id INTEGER PRIMARY KEY,gateway_id TEXT NOT NULL,station_id TEXT NOT NULL,node_num INTEGER NOT NULL,packet_id INTEGER NOT NULL,seq INTEGER NOT NULL,up_ms INTEGER NOT NULL,state TEXT NOT NULL CHECK(state IN ('ALARM','NORMAL','UNKNOWN')),reason TEXT NOT NULL,observed_at TEXT NOT NULL,received_at TEXT NOT NULL,payload TEXT NOT NULL CHECK(json_valid(payload)),UNIQUE(node_num,packet_id,up_ms,seq));
CREATE TABLE fishlake_pump_intervals_v2 (id TEXT PRIMARY KEY, node_num INTEGER NOT NULL, boot_id INTEGER NOT NULL, seq INTEGER NOT NULL, start_ms INTEGER NOT NULL, end_ms INTEGER NOT NULL, observed_at TEXT NOT NULL, received_at TEXT NOT NULL, payload TEXT NOT NULL CHECK(json_valid(payload)), station_id TEXT NOT NULL, client_id TEXT NOT NULL, telemetry TEXT NOT NULL CHECK(json_valid(telemetry)), UNIQUE(node_num,boot_id,seq));
CREATE TABLE fishlake_node_inventory (node_num INTEGER PRIMARY KEY, make_type TEXT NOT NULL CHECK(make_type IN ('Seeed','RAK','Heltec','Other','Unknown')), updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE fishlake_pump_alerts (id TEXT PRIMARY KEY,node_num INTEGER NOT NULL,kind TEXT NOT NULL CHECK(kind IN ('pump1-fault','pump2-fault','pump1-high-current','pump2-high-current','pump-telemetry-overdue')),opened_at TEXT NOT NULL,closed_at TEXT,sent_at TEXT,recovery_sent_at TEXT,delivery_error TEXT,claim_until TEXT,retired_at TEXT);
CREATE UNIQUE INDEX fishlake_open_alert ON fishlake_alerts(kind) WHERE closed_at IS NULL;
CREATE INDEX fishlake_station_event_time ON fishlake_events(observed_at DESC,id DESC);
CREATE INDEX fishlake_pump_station_time ON fishlake_pump_readings(station_id,received_at DESC);
CREATE INDEX fishlake_subscriber_pending ON fishlake_subscriber_deliveries(sent_at,cancelled_at,created_at);
CREATE INDEX fishlake_dynamic_node_time ON fishlake_dynamic_events(node_num,received_at);
CREATE INDEX fishlake_pump_intervals_boot ON fishlake_pump_intervals_v2(node_num,boot_id);
CREATE UNIQUE INDEX fishlake_pump_open_alert ON fishlake_pump_alerts(node_num,kind) WHERE closed_at IS NULL AND retired_at IS NULL;
CREATE VIEW fishlake_all_events AS SELECT id,gateway_id,station_id,node_num,packet_id,seq,up_ms,state,reason,observed_at,received_at,payload FROM fishlake_events UNION ALL SELECT id,gateway_id,station_id,node_num,packet_id,seq,up_ms,state,reason,observed_at,received_at,payload FROM fishlake_dynamic_events;
CREATE VIEW fishlake_all_alerts AS SELECT id,kind,opened_at,closed_at,sent_at,recovery_sent_at,delivery_error,claim_until FROM fishlake_alerts UNION ALL SELECT id,kind,opened_at,closed_at,sent_at,recovery_sent_at,delivery_error,claim_until FROM fishlake_pump_alerts WHERE retired_at IS NULL;
CREATE TRIGGER fishlake_pump_interval_publish AFTER INSERT ON fishlake_pump_intervals_v2 BEGIN INSERT INTO fishlake_pump_readings(id,station_id,client_id,received_at,observed_at,pump_telemetry,note,measurements_json) VALUES(NEW.id,NEW.station_id,NEW.client_id,NEW.received_at,NEW.observed_at,NEW.telemetry,'FLP2 interval',NEW.payload); END;