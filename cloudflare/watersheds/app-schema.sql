CREATE TABLE IF NOT EXISTS app_rate_limits(key TEXT PRIMARY KEY,bucket INTEGER NOT NULL,count INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS archived_rating_points(node_num INTEGER NOT NULL,curve_version INTEGER NOT NULL,measurement_date TEXT,measurement_time_local TEXT,stage_ft REAL NOT NULL,observed_discharge_cfs REAL,final_discharge_cfs REAL,point_type TEXT,included INTEGER NOT NULL,notes TEXT,PRIMARY KEY(node_num,curve_version,stage_ft));
CREATE TABLE IF NOT EXISTS app_state(key TEXT PRIMARY KEY,value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS app_sequences(name TEXT PRIMARY KEY,next_id INTEGER NOT NULL);
INSERT INTO app_sequences(name,next_id) SELECT 'alert_rules',COALESCE(MAX(id),0)+1 FROM alert_rules WHERE true ON CONFLICT(name) DO UPDATE SET next_id=MAX(next_id,excluded.next_id);
CREATE TRIGGER IF NOT EXISTS app_alert_rule_id AFTER INSERT ON alert_rules BEGIN UPDATE app_sequences SET next_id=MAX(next_id,NEW.id+1) WHERE name='alert_rules'; END;
CREATE TABLE IF NOT EXISTS app_visitors(visitor_hash TEXT PRIMARY KEY,first_seen_at TEXT NOT NULL,last_seen_day TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS creek_obs_node_received ON creek_observations(node_num,received_at DESC);
CREATE INDEX IF NOT EXISTS creek_obs_time ON creek_observations(observed_at DESC);
CREATE TABLE IF NOT EXISTS native_alert_evaluations(reading_id INTEGER NOT NULL,rule_id INTEGER NOT NULL,revision INTEGER NOT NULL,value REAL NOT NULL,observed_at TEXT NOT NULL,subject TEXT NOT NULL,body TEXT NOT NULL,PRIMARY KEY(reading_id,rule_id,revision));
CREATE TRIGGER IF NOT EXISTS native_apply_alert_evaluation AFTER INSERT ON native_alert_evaluations
 BEGIN
 INSERT INTO alert_deliveries(rule_id,reading_id,recipient,subject,body)
  SELECT r.id,NEW.reading_id,e.value,NEW.subject,NEW.body FROM alert_rules r,json_each(r.recipients) e
  WHERE r.id=NEW.rule_id AND r.enabled=1 AND r.revision=NEW.revision AND r.active=0
   AND (r.last_observed_at IS NULL OR julianday(r.last_observed_at)<julianday(NEW.observed_at))
   AND ((r.direction='above' AND NEW.value>r.threshold) OR (r.direction='below' AND NEW.value<r.threshold))
  ON CONFLICT(rule_id,reading_id,recipient) DO NOTHING;
 UPDATE alert_rules SET active=CASE WHEN direction='above' THEN CASE WHEN active=1 THEN NEW.value>=reset_value ELSE NEW.value>threshold END ELSE CASE WHEN active=1 THEN NEW.value<=reset_value ELSE NEW.value<threshold END END,
  last_observed_at=NEW.observed_at
  WHERE id=NEW.rule_id AND enabled=1 AND revision=NEW.revision AND (last_observed_at IS NULL OR julianday(last_observed_at)<julianday(NEW.observed_at));
 END;
CREATE TABLE IF NOT EXISTS native_offline_evaluations(rule_id INTEGER NOT NULL,revision INTEGER NOT NULL,last_received TEXT NOT NULL,offline INTEGER NOT NULL,subject TEXT NOT NULL,body TEXT NOT NULL,PRIMARY KEY(rule_id,revision,last_received,offline));
CREATE TRIGGER IF NOT EXISTS native_apply_offline_evaluation AFTER INSERT ON native_offline_evaluations
 BEGIN
 INSERT INTO alert_deliveries(rule_id,reading_id,recipient,subject,body)
  SELECT r.id,NULL,e.value,NEW.subject,NEW.body FROM alert_rules r,json_each(r.recipients) e
  WHERE r.id=NEW.rule_id AND r.enabled=1 AND r.revision=NEW.revision AND r.active=0 AND NEW.offline=1;
 UPDATE alert_rules SET active=NEW.offline,last_observed_at=NEW.last_received WHERE id=NEW.rule_id AND enabled=1 AND revision=NEW.revision;
 UPDATE alert_deliveries SET status='cancelled',error='Station resumed reporting'
  WHERE rule_id=NEW.rule_id AND reading_id IS NULL AND status='pending' AND NEW.offline=0 AND subject LIKE 'Moab Watersheds:%has not delivered telemetry%';
 END;
