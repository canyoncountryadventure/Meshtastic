-- Additive Fishlake Operations tables. Existing test packets and Moab controls are retained.
CREATE TABLE IF NOT EXISTS fishlake_operations (
 gateway_id TEXT PRIMARY KEY CHECK(gateway_id='heltec-fishlake'),
 client_id TEXT NOT NULL REFERENCES clients(id), station_id TEXT NOT NULL REFERENCES stations(id),
 node_num INTEGER NOT NULL CHECK(node_num=3257761772), notifications_enabled INTEGER NOT NULL DEFAULT 0,
 recipient TEXT NOT NULL, offline_minutes INTEGER NOT NULL DEFAULT 15,
 gateway_offline_minutes INTEGER NOT NULL DEFAULT 15,
 station_offline_email INTEGER NOT NULL DEFAULT 0 CHECK(station_offline_email IN (0,1)),
 gateway_offline_email INTEGER NOT NULL DEFAULT 0 CHECK(gateway_offline_email IN (0,1)),
 station_email_since TEXT, gateway_email_since TEXT, force_poll_revision INTEGER NOT NULL DEFAULT 0, force_poll_requested_at TEXT
);
INSERT OR IGNORE INTO fishlake_operations(gateway_id,client_id,station_id,node_num,recipient)
 SELECT 'heltec-fishlake',c.id,s.id,3257761772,c.alert_email FROM clients c JOIN stations s ON s.client_id=c.id
 WHERE c.name='Fishlake NF' AND s.name='Doctor Creek';
CREATE TABLE IF NOT EXISTS fishlake_events (
 id INTEGER PRIMARY KEY, gateway_id TEXT NOT NULL CHECK(gateway_id='heltec-fishlake'),
 station_id TEXT NOT NULL REFERENCES stations(id), node_num INTEGER NOT NULL CHECK(node_num=3257761772),
 packet_id INTEGER NOT NULL, seq INTEGER NOT NULL, up_ms INTEGER NOT NULL,
 state TEXT NOT NULL CHECK(state IN ('ALARM','NORMAL','UNKNOWN')), reason TEXT NOT NULL,
 observed_at TEXT NOT NULL, received_at TEXT NOT NULL, payload TEXT NOT NULL,
 UNIQUE(node_num,packet_id,up_ms,seq)
);
CREATE INDEX IF NOT EXISTS fishlake_event_time ON fishlake_events(observed_at DESC,id DESC);
CREATE TABLE IF NOT EXISTS fishlake_alerts (
 id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK(kind IN ('alarm','station-offline','gateway-offline')),
 opened_at TEXT NOT NULL, closed_at TEXT, sent_at TEXT, recovery_sent_at TEXT,
 delivery_error TEXT, claim_until TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS fishlake_open_alert ON fishlake_alerts(kind) WHERE closed_at IS NULL;
CREATE TABLE IF NOT EXISTS fishlake_actions (
 id TEXT PRIMARY KEY, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 actor TEXT NOT NULL, action TEXT NOT NULL, detail TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS fishlake_releases (
 id TEXT PRIMARY KEY, version TEXT NOT NULL UNIQUE, url TEXT NOT NULL,
 sha256 TEXT NOT NULL, size_bytes INTEGER NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS fishlake_sentinel_seeed_test_packets (
 id INTEGER PRIMARY KEY, node_num INTEGER NOT NULL CHECK(node_num=3257761772),
 packet_id INTEGER NOT NULL,node_uptime_ms INTEGER NOT NULL,seq INTEGER NOT NULL,
 state TEXT NOT NULL CHECK(state IN ('ALARM','NORMAL','UNKNOWN')),
 reason TEXT NOT NULL CHECK(reason IN ('BOOT','CHANGE','HEARTBEAT','DM')),
 raw INTEGER NOT NULL CHECK(raw IN (0,1)),received_at TEXT NOT NULL,
 gateway_rx_utc INTEGER,age_ms INTEGER NOT NULL,rssi INTEGER NOT NULL,snr REAL NOT NULL,
 changes INTEGER NOT NULL,node_lost INTEGER NOT NULL,gateway_dropped INTEGER NOT NULL,
 UNIQUE(node_num,packet_id,node_uptime_ms,seq)
);
CREATE TABLE IF NOT EXISTS fishlake_poll_overrides (
 node_num INTEGER PRIMARY KEY CHECK(node_num=3257761772),enabled INTEGER NOT NULL DEFAULT 1,
 interval_minutes INTEGER NOT NULL DEFAULT 5 CHECK(interval_minutes IN (5,10,15,30,60))
);
INSERT OR IGNORE INTO fishlake_poll_overrides(node_num,enabled,interval_minutes)
 SELECT 3257761772,poll_enabled,poll_minutes FROM fishlake_sentinel_config WHERE gateway_id='heltec-fishlake';

-- Fishlake authenticated email subscriptions and per-recipient delivery ledger.
CREATE TABLE IF NOT EXISTS fishlake_email_subscribers (client_id TEXT NOT NULL,email TEXT NOT NULL COLLATE NOCASE,active INTEGER NOT NULL DEFAULT 1 CHECK(active IN(0,1)),created_at TEXT NOT NULL,updated_at TEXT NOT NULL,active_since TEXT NOT NULL,alert_mask INTEGER NOT NULL DEFAULT 0 CHECK(alert_mask BETWEEN 0 AND 15),PRIMARY KEY(client_id,email));
CREATE TABLE IF NOT EXISTS fishlake_subscriber_deliveries (id TEXT PRIMARY KEY,alert_id TEXT NOT NULL,client_id TEXT NOT NULL,email TEXT NOT NULL COLLATE NOCASE,phase TEXT NOT NULL CHECK(phase IN('alarm','restored')),created_at TEXT NOT NULL,sent_at TEXT,claim_until TEXT,error TEXT,attempts INTEGER NOT NULL DEFAULT 0,cancelled_at TEXT,UNIQUE(alert_id,client_id,email,phase));
CREATE INDEX IF NOT EXISTS fishlake_subscriber_pending ON fishlake_subscriber_deliveries(sent_at,cancelled_at,created_at);

-- Existing D1 databases: inspect PRAGMA table_info first, then add any missing columns with ALTER TABLE ADD COLUMN using the definitions above.
-- Alert mask: 1=Doctor Creek alarm, 2=alarm restored, 4=station offline/restored, 8=gateway offline/restored. Zero is no opt-in.
