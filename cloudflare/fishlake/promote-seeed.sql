-- One-time migration: replace the Fishlake station radio; retain former records as archives.
ALTER TABLE fishlake_operations RENAME TO fishlake_operations_rak_archive;
ALTER TABLE fishlake_events RENAME TO fishlake_events_rak_archive;
CREATE TABLE fishlake_operations (
 gateway_id TEXT PRIMARY KEY CHECK(gateway_id='heltec-fishlake'),
 client_id TEXT NOT NULL REFERENCES clients(id), station_id TEXT NOT NULL REFERENCES stations(id),
 node_num INTEGER NOT NULL CHECK(node_num=3257761772), notifications_enabled INTEGER NOT NULL DEFAULT 0,
 recipient TEXT NOT NULL, offline_minutes INTEGER NOT NULL DEFAULT 15,
 gateway_offline_minutes INTEGER NOT NULL DEFAULT 15, force_poll_revision INTEGER NOT NULL DEFAULT 0, force_poll_requested_at TEXT
);
INSERT INTO fishlake_operations SELECT gateway_id,client_id,station_id,3257761772,notifications_enabled,recipient,offline_minutes,gateway_offline_minutes,0,NULL FROM fishlake_operations_rak_archive;
CREATE TABLE fishlake_events (
 id INTEGER PRIMARY KEY, gateway_id TEXT NOT NULL CHECK(gateway_id='heltec-fishlake'),
 station_id TEXT NOT NULL REFERENCES stations(id), node_num INTEGER NOT NULL CHECK(node_num=3257761772),
 packet_id INTEGER NOT NULL, seq INTEGER NOT NULL, up_ms INTEGER NOT NULL,
 state TEXT NOT NULL CHECK(state IN ('ALARM','NORMAL','UNKNOWN')), reason TEXT NOT NULL,
 observed_at TEXT NOT NULL, received_at TEXT NOT NULL, payload TEXT NOT NULL,
 UNIQUE(node_num,packet_id,up_ms,seq)
);
CREATE INDEX fishlake_station_event_time ON fishlake_events(observed_at DESC,id DESC);
UPDATE fishlake_sentinel_config SET revision=revision+1 WHERE gateway_id='heltec-fishlake';
