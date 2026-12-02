-- Install only in an isolated native-writer database until final writer cutover.
-- The durable sequence prevents observation ID reuse after deleting the newest row.
CREATE TABLE IF NOT EXISTS native_ingest_sequence (
 id INTEGER PRIMARY KEY CHECK(id=1),
 next_id INTEGER NOT NULL CHECK(next_id>0 AND next_id<=9007199254740000)
);
INSERT INTO native_ingest_sequence(id,next_id)
 SELECT 1,COALESCE(MAX(source_id),0)+1 FROM creek_observations WHERE true
 ON CONFLICT(id) DO UPDATE SET next_id=MAX(next_id,excluded.next_id);

-- Receipt of telemetry and creation of this work item commit together.
-- A future alert evaluator must process this queue before native production use.
CREATE TABLE IF NOT EXISTS native_ingest_alert_queue (
 reading_id INTEGER PRIMARY KEY,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','processed')),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS native_ingest_alert_pending ON native_ingest_alert_queue(status,reading_id);
CREATE TRIGGER IF NOT EXISTS native_station_required
 BEFORE INSERT ON creek_observations
 WHEN NOT EXISTS(SELECT 1 FROM creek_stations WHERE node_num=NEW.node_num AND enabled=1)
 BEGIN SELECT RAISE(ABORT,'Station not registered or disabled'); END;
CREATE TRIGGER IF NOT EXISTS native_observation_inserted
 AFTER INSERT ON creek_observations
 BEGIN
  UPDATE native_ingest_sequence SET next_id=MAX(next_id,NEW.source_id+1) WHERE id=1;
  INSERT INTO native_ingest_alert_queue(reading_id)
   SELECT NEW.source_id WHERE NEW.telemetry_type!='mx2501';
 END;
CREATE TABLE IF NOT EXISTS native_acceptance_runs (
 version TEXT PRIMARY KEY,
 ok INTEGER NOT NULL,
 details TEXT NOT NULL,
 completed_at TEXT NOT NULL
);
