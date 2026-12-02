-- Historical snapshots only. Never used to evaluate alerts or activate curves.
CREATE TABLE IF NOT EXISTS legacy_migration_archive(
 source_database TEXT NOT NULL,
 source_table TEXT NOT NULL,
 source_key TEXT NOT NULL,
 record_json TEXT NOT NULL CHECK(json_valid(record_json)),
 record_sha256 TEXT NOT NULL CHECK(length(record_sha256)=64),
 archived_at TEXT NOT NULL DEFAULT(strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 PRIMARY KEY(source_database,source_table,source_key,record_sha256)
);
