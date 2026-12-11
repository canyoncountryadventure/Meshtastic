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
INSERT OR IGNORE INTO fishlake_events(gateway_id,station_id,node_num,packet_id,seq,up_ms,state,reason,observed_at,received_at,payload)
 SELECT 'heltec-fishlake',o.station_id,p.node_num,p.packet_id,p.seq,p.node_uptime_ms,p.state,p.reason,
 CASE WHEN p.gateway_rx_utc BETWEEN 1700000000 AND CAST(strftime('%s',p.received_at) AS INTEGER)+60 THEN strftime('%Y-%m-%dT%H:%M:%fZ',p.gateway_rx_utc,'unixepoch') ELSE p.received_at END,p.received_at,
 json_object('gateway','heltec-fishlake','node',p.node_num,'packet_id',p.packet_id,'seq',p.seq,'up_ms',p.node_uptime_ms,'state',p.state,'reason',p.reason,'raw',p.raw,'changes',p.changes,'lost',p.node_lost,'gateway_dropped',p.gateway_dropped,'received_utc',p.gateway_rx_utc,'age_ms',p.age_ms,'rssi',p.rssi,'snr',p.snr,'commissioning_record',1)
 FROM fishlake_sentinel_seeed_test_packets p JOIN fishlake_operations o ON o.node_num=p.node_num;
UPDATE fishlake_sentinel_config SET revision=revision+1 WHERE gateway_id='heltec-fishlake';
