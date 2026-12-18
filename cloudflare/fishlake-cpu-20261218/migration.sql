CREATE TABLE IF NOT EXISTS fishlake_runtime (
 id INTEGER PRIMARY KEY CHECK(id=1), station_name TEXT NOT NULL,
 alarm_ready INTEGER NOT NULL DEFAULT 0, alarm_gen INTEGER NOT NULL DEFAULT 0,
 alarm_current TEXT, alarm_known TEXT, pump_gen INTEGER NOT NULL DEFAULT 1,
 pump_done INTEGER NOT NULL DEFAULT 0, pump_at TEXT, pump_max_age INTEGER,
 notify_gen INTEGER NOT NULL DEFAULT 1, notify_done INTEGER NOT NULL DEFAULT 0,
 dashboard_gen INTEGER NOT NULL DEFAULT 0, pump_ui_gen INTEGER NOT NULL DEFAULT 0
);

INSERT OR IGNORE INTO fishlake_runtime(id,station_name) VALUES(1,'Doctor Creek');

CREATE TABLE IF NOT EXISTS fishlake_ntfy_settings (
 id INTEGER PRIMARY KEY CHECK(id=1), topic TEXT, enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN(0,1)),
 event_mask INTEGER NOT NULL DEFAULT 3 CHECK(event_mask BETWEEN 0 AND 127), verified_topic TEXT, verified_at TEXT
);

INSERT OR IGNORE INTO fishlake_ntfy_settings(id) VALUES(1);

CREATE TABLE IF NOT EXISTS fishlake_ntfy_outbox (
 id TEXT PRIMARY KEY, kind TEXT NOT NULL, phase TEXT NOT NULL CHECK(phase IN('alarm','restored')),
 topic TEXT NOT NULL, created_at TEXT NOT NULL, due_at TEXT NOT NULL, sent_at TEXT, claim_until TEXT,
 attempts INTEGER NOT NULL DEFAULT 0, error TEXT, provider_id TEXT
);

CREATE INDEX IF NOT EXISTS fishlake_ntfy_due ON fishlake_ntfy_outbox(due_at,id) WHERE sent_at IS NULL;

CREATE INDEX IF NOT EXISTS fishlake_dynamic_observed ON fishlake_dynamic_events(node_num,observed_at DESC,id DESC);

CREATE INDEX IF NOT EXISTS fishlake_registry_node ON fishlake_registry_issued(node_num,revision DESC);

CREATE INDEX IF NOT EXISTS fishlake_pump_latest ON fishlake_pump_intervals_v2(node_num,station_id,client_id,observed_at DESC,received_at DESC);

CREATE INDEX IF NOT EXISTS fishlake_pump_hist_observed ON fishlake_pump_readings(station_id,client_id,observed_at DESC,id DESC);

CREATE INDEX IF NOT EXISTS fishlake_delivery_due ON fishlake_subscriber_deliveries(client_id,claim_until,created_at,id) WHERE sent_at IS NULL AND cancelled_at IS NULL;

CREATE TRIGGER IF NOT EXISTS cpu_fishlake_events_insert AFTER INSERT ON fishlake_events BEGIN
 UPDATE fishlake_runtime SET dashboard_gen=dashboard_gen+1,
 alarm_gen=alarm_gen+CASE WHEN NEW.reason<>'DM' AND EXISTS(SELECT 1 FROM fishlake_registry_applied r WHERE r.gateway_id='heltec-fishlake' AND r.node_num=NEW.node_num AND (r.node_since IS NULL OR NEW.observed_at>=r.node_since)) THEN 1 ELSE 0 END WHERE id=1;
 UPDATE fishlake_runtime SET alarm_current=json_object('id',NEW.id,'node_num',NEW.node_num,'seq',NEW.seq,'up_ms',NEW.up_ms,'state',NEW.state,'reason',NEW.reason,'observed_at',NEW.observed_at,'received_at',NEW.received_at),alarm_known=CASE WHEN NEW.state='UNKNOWN' THEN alarm_known ELSE json_object('id',NEW.id,'node_num',NEW.node_num,'seq',NEW.seq,'up_ms',NEW.up_ms,'state',NEW.state,'reason',NEW.reason,'observed_at',NEW.observed_at,'received_at',NEW.received_at) END
 WHERE id=1 AND alarm_ready=1 AND NEW.reason<>'DM'
 AND EXISTS(SELECT 1 FROM fishlake_registry_applied r WHERE r.gateway_id='heltec-fishlake' AND r.node_num=NEW.node_num AND (r.node_since IS NULL OR NEW.observed_at>=r.node_since)) AND (alarm_current IS NULL OR
 (NEW.reason='BOOT' AND NEW.seq<json_extract(alarm_current,'$.seq') AND NEW.up_ms<json_extract(alarm_current,'$.up_ms')) OR
 (NEW.up_ms<>json_extract(alarm_current,'$.up_ms') AND ((NEW.up_ms-json_extract(alarm_current,'$.up_ms')+4294967296)%4294967296) BETWEEN 1 AND 2147483647) OR
 (NEW.up_ms=json_extract(alarm_current,'$.up_ms') AND ((NEW.seq-json_extract(alarm_current,'$.seq')+4294967296)%4294967296) BETWEEN 1 AND 2147483647));
 END;

CREATE TRIGGER IF NOT EXISTS cpu_fishlake_events_update AFTER UPDATE ON fishlake_events BEGIN
 UPDATE fishlake_runtime SET alarm_ready=0,alarm_gen=alarm_gen+1,dashboard_gen=dashboard_gen+1 WHERE id=1;
 END;

CREATE TRIGGER IF NOT EXISTS cpu_fishlake_events_delete AFTER DELETE ON fishlake_events BEGIN
 UPDATE fishlake_runtime SET alarm_ready=0,alarm_gen=alarm_gen+1,dashboard_gen=dashboard_gen+1 WHERE id=1;
 END;

CREATE TRIGGER IF NOT EXISTS cpu_fishlake_dynamic_events_insert AFTER INSERT ON fishlake_dynamic_events BEGIN
 UPDATE fishlake_runtime SET dashboard_gen=dashboard_gen+1,
 alarm_gen=alarm_gen+CASE WHEN NEW.reason<>'DM' AND EXISTS(SELECT 1 FROM fishlake_registry_applied r WHERE r.gateway_id='heltec-fishlake' AND r.node_num=NEW.node_num AND (r.node_since IS NULL OR NEW.observed_at>=r.node_since)) THEN 1 ELSE 0 END WHERE id=1;
 UPDATE fishlake_runtime SET alarm_current=json_object('id',NEW.id,'node_num',NEW.node_num,'seq',NEW.seq,'up_ms',NEW.up_ms,'state',NEW.state,'reason',NEW.reason,'observed_at',NEW.observed_at,'received_at',NEW.received_at),alarm_known=CASE WHEN NEW.state='UNKNOWN' THEN alarm_known ELSE json_object('id',NEW.id,'node_num',NEW.node_num,'seq',NEW.seq,'up_ms',NEW.up_ms,'state',NEW.state,'reason',NEW.reason,'observed_at',NEW.observed_at,'received_at',NEW.received_at) END
 WHERE id=1 AND alarm_ready=1 AND NEW.reason<>'DM'
 AND EXISTS(SELECT 1 FROM fishlake_registry_applied r WHERE r.gateway_id='heltec-fishlake' AND r.node_num=NEW.node_num AND (r.node_since IS NULL OR NEW.observed_at>=r.node_since)) AND (alarm_current IS NULL OR
 (NEW.reason='BOOT' AND NEW.seq<json_extract(alarm_current,'$.seq') AND NEW.up_ms<json_extract(alarm_current,'$.up_ms')) OR
 (NEW.up_ms<>json_extract(alarm_current,'$.up_ms') AND ((NEW.up_ms-json_extract(alarm_current,'$.up_ms')+4294967296)%4294967296) BETWEEN 1 AND 2147483647) OR
 (NEW.up_ms=json_extract(alarm_current,'$.up_ms') AND ((NEW.seq-json_extract(alarm_current,'$.seq')+4294967296)%4294967296) BETWEEN 1 AND 2147483647));
 END;

CREATE TRIGGER IF NOT EXISTS cpu_fishlake_dynamic_events_update AFTER UPDATE ON fishlake_dynamic_events BEGIN
 UPDATE fishlake_runtime SET alarm_ready=0,alarm_gen=alarm_gen+1,dashboard_gen=dashboard_gen+1 WHERE id=1;
 END;

CREATE TRIGGER IF NOT EXISTS cpu_fishlake_dynamic_events_delete AFTER DELETE ON fishlake_dynamic_events BEGIN
 UPDATE fishlake_runtime SET alarm_ready=0,alarm_gen=alarm_gen+1,dashboard_gen=dashboard_gen+1 WHERE id=1;
 END;

CREATE TRIGGER IF NOT EXISTS cpu_alarm_state_transition AFTER UPDATE OF alarm_current,alarm_known,alarm_ready ON fishlake_runtime
 WHEN NEW.alarm_ready=1 AND NEW.alarm_known IS NOT NULL AND (OLD.alarm_ready<>1 OR json_extract(OLD.alarm_known,'$.state') IS NOT json_extract(NEW.alarm_known,'$.state'))
 BEGIN
 INSERT OR IGNORE INTO fishlake_alerts(id,kind,opened_at)
 SELECT lower(hex(randomblob(16))),'alarm',strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE json_extract(NEW.alarm_known,'$.state')='ALARM' AND NOT EXISTS(SELECT 1 FROM fishlake_alerts WHERE kind='alarm' AND closed_at IS NULL);
 UPDATE fishlake_alerts SET closed_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE kind='alarm' AND closed_at IS NULL AND json_extract(NEW.alarm_known,'$.state')='NORMAL';
 END;

CREATE TRIGGER IF NOT EXISTS cpu_registry_update AFTER UPDATE OF node_num,node_since ON fishlake_registry_applied
 WHEN OLD.node_num IS NOT NEW.node_num OR OLD.node_since IS NOT NEW.node_since BEGIN
 UPDATE fishlake_runtime SET alarm_ready=0,alarm_gen=alarm_gen+1,alarm_current=NULL,alarm_known=NULL,pump_gen=pump_gen+1,pump_at=NULL,pump_max_age=NULL,dashboard_gen=dashboard_gen+1,pump_ui_gen=pump_ui_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_fishlake_pump_intervals_v2_insert AFTER INSERT ON fishlake_pump_intervals_v2 BEGIN UPDATE fishlake_runtime SET pump_gen=pump_gen+1,dashboard_gen=dashboard_gen+1,pump_ui_gen=pump_ui_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_fishlake_pump_intervals_v2_update AFTER UPDATE ON fishlake_pump_intervals_v2 BEGIN UPDATE fishlake_runtime SET pump_gen=pump_gen+1,dashboard_gen=dashboard_gen+1,pump_ui_gen=pump_ui_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_fishlake_pump_intervals_v2_delete AFTER DELETE ON fishlake_pump_intervals_v2 BEGIN UPDATE fishlake_runtime SET pump_gen=pump_gen+1,dashboard_gen=dashboard_gen+1,pump_ui_gen=pump_ui_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_fishlake_pump_readings_insert AFTER INSERT ON fishlake_pump_readings BEGIN UPDATE fishlake_runtime SET dashboard_gen=dashboard_gen+1,pump_ui_gen=pump_ui_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_fishlake_pump_readings_update AFTER UPDATE ON fishlake_pump_readings BEGIN UPDATE fishlake_runtime SET dashboard_gen=dashboard_gen+1,pump_ui_gen=pump_ui_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_fishlake_pump_readings_delete AFTER DELETE ON fishlake_pump_readings BEGIN UPDATE fishlake_runtime SET dashboard_gen=dashboard_gen+1,pump_ui_gen=pump_ui_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_plan_update AFTER UPDATE ON fishlake_commissioning_plan BEGIN UPDATE fishlake_runtime SET pump_gen=pump_gen+1,dashboard_gen=dashboard_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_notify_fishlake_alerts_insert AFTER INSERT ON fishlake_alerts BEGIN UPDATE fishlake_runtime SET notify_gen=notify_gen+1,dashboard_gen=dashboard_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_notify_fishlake_alerts_update AFTER UPDATE ON fishlake_alerts BEGIN UPDATE fishlake_runtime SET notify_gen=notify_gen+1,dashboard_gen=dashboard_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_notify_fishlake_alerts_delete AFTER DELETE ON fishlake_alerts BEGIN UPDATE fishlake_runtime SET notify_gen=notify_gen+1,dashboard_gen=dashboard_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_notify_fishlake_pump_alerts_insert AFTER INSERT ON fishlake_pump_alerts BEGIN UPDATE fishlake_runtime SET notify_gen=notify_gen+1,dashboard_gen=dashboard_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_notify_fishlake_pump_alerts_update AFTER UPDATE ON fishlake_pump_alerts BEGIN UPDATE fishlake_runtime SET notify_gen=notify_gen+1,dashboard_gen=dashboard_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_notify_fishlake_pump_alerts_delete AFTER DELETE ON fishlake_pump_alerts BEGIN UPDATE fishlake_runtime SET notify_gen=notify_gen+1,dashboard_gen=dashboard_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_notify_fishlake_email_subscribers_insert AFTER INSERT ON fishlake_email_subscribers BEGIN UPDATE fishlake_runtime SET notify_gen=notify_gen+1,dashboard_gen=dashboard_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_notify_fishlake_email_subscribers_update AFTER UPDATE ON fishlake_email_subscribers BEGIN UPDATE fishlake_runtime SET notify_gen=notify_gen+1,dashboard_gen=dashboard_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_notify_fishlake_email_subscribers_delete AFTER DELETE ON fishlake_email_subscribers BEGIN UPDATE fishlake_runtime SET notify_gen=notify_gen+1,dashboard_gen=dashboard_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_notify_fishlake_operations_insert AFTER INSERT ON fishlake_operations BEGIN UPDATE fishlake_runtime SET notify_gen=notify_gen+1,dashboard_gen=dashboard_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_notify_fishlake_operations_update AFTER UPDATE ON fishlake_operations BEGIN UPDATE fishlake_runtime SET notify_gen=notify_gen+1,dashboard_gen=dashboard_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_notify_fishlake_operations_delete AFTER DELETE ON fishlake_operations BEGIN UPDATE fishlake_runtime SET notify_gen=notify_gen+1,dashboard_gen=dashboard_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_notify_fishlake_ntfy_settings_insert AFTER INSERT ON fishlake_ntfy_settings BEGIN UPDATE fishlake_runtime SET notify_gen=notify_gen+1,dashboard_gen=dashboard_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_notify_fishlake_ntfy_settings_update AFTER UPDATE ON fishlake_ntfy_settings BEGIN UPDATE fishlake_runtime SET notify_gen=notify_gen+1,dashboard_gen=dashboard_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_notify_fishlake_ntfy_settings_delete AFTER DELETE ON fishlake_ntfy_settings BEGIN UPDATE fishlake_runtime SET notify_gen=notify_gen+1,dashboard_gen=dashboard_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_ui_fishlake_subscriber_deliveries_insert AFTER INSERT ON fishlake_subscriber_deliveries BEGIN UPDATE fishlake_runtime SET dashboard_gen=dashboard_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_ui_fishlake_subscriber_deliveries_update AFTER UPDATE ON fishlake_subscriber_deliveries BEGIN UPDATE fishlake_runtime SET dashboard_gen=dashboard_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_ui_fishlake_subscriber_deliveries_delete AFTER DELETE ON fishlake_subscriber_deliveries BEGIN UPDATE fishlake_runtime SET dashboard_gen=dashboard_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_ui_fishlake_actions_insert AFTER INSERT ON fishlake_actions BEGIN UPDATE fishlake_runtime SET dashboard_gen=dashboard_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_ui_fishlake_actions_update AFTER UPDATE ON fishlake_actions BEGIN UPDATE fishlake_runtime SET dashboard_gen=dashboard_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_ui_fishlake_actions_delete AFTER DELETE ON fishlake_actions BEGIN UPDATE fishlake_runtime SET dashboard_gen=dashboard_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_ui_fishlake_node_inventory_insert AFTER INSERT ON fishlake_node_inventory BEGIN UPDATE fishlake_runtime SET dashboard_gen=dashboard_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_ui_fishlake_node_inventory_update AFTER UPDATE ON fishlake_node_inventory BEGIN UPDATE fishlake_runtime SET dashboard_gen=dashboard_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_ui_fishlake_node_inventory_delete AFTER DELETE ON fishlake_node_inventory BEGIN UPDATE fishlake_runtime SET dashboard_gen=dashboard_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_ui_fishlake_sentinel_config_insert AFTER INSERT ON fishlake_sentinel_config BEGIN UPDATE fishlake_runtime SET dashboard_gen=dashboard_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_ui_fishlake_sentinel_config_update AFTER UPDATE ON fishlake_sentinel_config BEGIN UPDATE fishlake_runtime SET dashboard_gen=dashboard_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_ui_fishlake_sentinel_config_delete AFTER DELETE ON fishlake_sentinel_config BEGIN UPDATE fishlake_runtime SET dashboard_gen=dashboard_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_ui_fishlake_releases_insert AFTER INSERT ON fishlake_releases BEGIN UPDATE fishlake_runtime SET dashboard_gen=dashboard_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_ui_fishlake_releases_update AFTER UPDATE ON fishlake_releases BEGIN UPDATE fishlake_runtime SET dashboard_gen=dashboard_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_ui_fishlake_releases_delete AFTER DELETE ON fishlake_releases BEGIN UPDATE fishlake_runtime SET dashboard_gen=dashboard_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_ui_fishlake_ntfy_outbox_insert AFTER INSERT ON fishlake_ntfy_outbox BEGIN UPDATE fishlake_runtime SET dashboard_gen=dashboard_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_ui_fishlake_ntfy_outbox_update AFTER UPDATE ON fishlake_ntfy_outbox BEGIN UPDATE fishlake_runtime SET dashboard_gen=dashboard_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_ui_fishlake_ntfy_outbox_delete AFTER DELETE ON fishlake_ntfy_outbox BEGIN UPDATE fishlake_runtime SET dashboard_gen=dashboard_gen+1 WHERE id=1; END;

CREATE TRIGGER IF NOT EXISTS cpu_ntfy_fishlake_alerts_insert AFTER INSERT ON fishlake_alerts
 WHEN NEW.closed_at IS NULL BEGIN
 INSERT OR IGNORE INTO fishlake_ntfy_outbox(id,kind,phase,topic,created_at,due_at)
 SELECT NEW.id||':alarm',NEW.kind,'alarm',n.topic,strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now')
 FROM fishlake_ntfy_settings n JOIN fishlake_operations o ON o.gateway_id='heltec-fishlake'
 WHERE n.id=1 AND n.enabled=1 AND n.topic=n.verified_topic AND o.notifications_enabled=1 AND (n.event_mask & (CASE NEW.kind WHEN 'alarm' THEN 1 WHEN 'station-offline' THEN 4 WHEN 'gateway-offline' THEN 8 WHEN 'pump1-fault' THEN 16 WHEN 'pump2-fault' THEN 16 WHEN 'pump1-high-current' THEN 32 WHEN 'pump2-high-current' THEN 32 WHEN 'pump-telemetry-overdue' THEN 64 ELSE 0 END))<>0;
 END;

CREATE TRIGGER IF NOT EXISTS cpu_ntfy_fishlake_alerts_update AFTER UPDATE ON fishlake_alerts
 WHEN OLD.closed_at IS NULL AND NEW.closed_at IS NOT NULL BEGIN
 INSERT OR IGNORE INTO fishlake_ntfy_outbox(id,kind,phase,topic,created_at,due_at)
 SELECT NEW.id||':restored',NEW.kind,'restored',n.topic,strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now')
 FROM fishlake_ntfy_settings n JOIN fishlake_operations o ON o.gateway_id='heltec-fishlake'
 WHERE n.id=1 AND n.enabled=1 AND n.topic=n.verified_topic AND o.notifications_enabled=1 AND (n.event_mask & (CASE NEW.kind WHEN 'alarm' THEN 2 WHEN 'station-offline' THEN 4 WHEN 'gateway-offline' THEN 8 WHEN 'pump1-fault' THEN 16 WHEN 'pump2-fault' THEN 16 WHEN 'pump1-high-current' THEN 32 WHEN 'pump2-high-current' THEN 32 WHEN 'pump-telemetry-overdue' THEN 64 ELSE 0 END))<>0;
 END;

CREATE TRIGGER IF NOT EXISTS cpu_ntfy_fishlake_pump_alerts_insert AFTER INSERT ON fishlake_pump_alerts
 WHEN NEW.closed_at IS NULL AND NEW.retired_at IS NULL BEGIN
 INSERT OR IGNORE INTO fishlake_ntfy_outbox(id,kind,phase,topic,created_at,due_at)
 SELECT NEW.id||':alarm',NEW.kind,'alarm',n.topic,strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now')
 FROM fishlake_ntfy_settings n JOIN fishlake_operations o ON o.gateway_id='heltec-fishlake'
 WHERE n.id=1 AND n.enabled=1 AND n.topic=n.verified_topic AND o.notifications_enabled=1 AND (n.event_mask & (CASE NEW.kind WHEN 'alarm' THEN 1 WHEN 'station-offline' THEN 4 WHEN 'gateway-offline' THEN 8 WHEN 'pump1-fault' THEN 16 WHEN 'pump2-fault' THEN 16 WHEN 'pump1-high-current' THEN 32 WHEN 'pump2-high-current' THEN 32 WHEN 'pump-telemetry-overdue' THEN 64 ELSE 0 END))<>0;
 END;

CREATE TRIGGER IF NOT EXISTS cpu_ntfy_fishlake_pump_alerts_update AFTER UPDATE ON fishlake_pump_alerts
 WHEN OLD.closed_at IS NULL AND NEW.closed_at IS NOT NULL AND NEW.retired_at IS NULL BEGIN
 INSERT OR IGNORE INTO fishlake_ntfy_outbox(id,kind,phase,topic,created_at,due_at)
 SELECT NEW.id||':restored',NEW.kind,'restored',n.topic,strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now')
 FROM fishlake_ntfy_settings n JOIN fishlake_operations o ON o.gateway_id='heltec-fishlake'
 WHERE n.id=1 AND n.enabled=1 AND n.topic=n.verified_topic AND o.notifications_enabled=1 AND (n.event_mask & (CASE NEW.kind WHEN 'alarm' THEN 2 WHEN 'station-offline' THEN 4 WHEN 'gateway-offline' THEN 8 WHEN 'pump1-fault' THEN 16 WHEN 'pump2-fault' THEN 16 WHEN 'pump1-high-current' THEN 32 WHEN 'pump2-high-current' THEN 32 WHEN 'pump-telemetry-overdue' THEN 64 ELSE 0 END))<>0;
 END;
