-- One-time migration from the inspected schema to backend/db.sql.
-- Run inside a transaction. The inspected database had no application rows.
-- Stop if rows appeared since inspection; do not guess owners or snapshots.
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';
SET LOCAL search_path = public;
LOCK TABLE users, sessions, networks, devices, connections, configurations,
  configuration_targets, deployments, deployment_results,
  configuration_backups, network_members IN ACCESS EXCLUSIVE MODE;

DO $$
DECLARE table_name text; has_rows boolean;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'users', 'sessions', 'networks', 'devices', 'connections', 'configurations',
    'configuration_targets', 'deployments', 'deployment_results',
    'configuration_backups', 'network_members'
  ] LOOP
    EXECUTE format('SELECT EXISTS (SELECT 1 FROM public.%I)', table_name) INTO has_rows;
    IF has_rows THEN
      RAISE EXCEPTION 'Table % now contains data; review backfill before migrating', table_name;
    END IF;
  END LOOP;
END $$;

ALTER TABLE users
  ALTER COLUMN role SET DEFAULT 'USER',
  ALTER COLUMN is_active SET DEFAULT TRUE,
  ADD CONSTRAINT users_role_check CHECK (role IN ('ADMIN', 'USER'));

ALTER TABLE sessions ALTER COLUMN created_at SET NOT NULL;
ALTER TABLE networks
  ADD COLUMN user_id INT NOT NULL REFERENCES users(id),
  ALTER COLUMN created_at SET NOT NULL,
  ALTER COLUMN updated_at SET NOT NULL;

ALTER TABLE devices
  DROP CONSTRAINT devices_hostname_key,
  DROP CONSTRAINT devices_ip_address_key,
  ADD UNIQUE (network_id, hostname),
  ADD UNIQUE (network_id, ip_address),
  ADD CHECK (ssh_port BETWEEN 1 AND 65535),
  ALTER COLUMN status SET DEFAULT 'UNKNOWN',
  ALTER COLUMN last_checked_at TYPE TIMESTAMPTZ USING last_checked_at AT TIME ZONE 'UTC',
  ALTER COLUMN created_at TYPE TIMESTAMPTZ USING created_at AT TIME ZONE 'UTC',
  ALTER COLUMN updated_at TYPE TIMESTAMPTZ USING updated_at AT TIME ZONE 'UTC',
  ALTER COLUMN deleted_at TYPE TIMESTAMPTZ USING deleted_at AT TIME ZONE 'UTC',
  ALTER COLUMN created_at SET DEFAULT NOW(),
  ALTER COLUMN updated_at SET DEFAULT NOW();

ALTER TABLE connections
  ADD CHECK (source_device_id <> target_device_id),
  ADD UNIQUE (network_id, source_device_id, source_interface, target_device_id, target_interface);

ALTER TABLE configurations
  ALTER COLUMN configuration_type TYPE configuration_type USING configuration_type::configuration_type,
  ADD COLUMN created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ADD COLUMN updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ADD CHECK (jsonb_typeof(parameters) = 'object');

ALTER TABLE configuration_targets
  ALTER COLUMN validated_at TYPE TIMESTAMPTZ USING validated_at AT TIME ZONE 'UTC',
  ADD CHECK (jsonb_typeof(parameters_override) = 'object');

CREATE TYPE deployment_status AS ENUM ('PENDING', 'RUNNING', 'SUCCESS', 'FAILED', 'PARTIAL_SUCCESS');
ALTER TABLE deployments
  ADD COLUMN configuration_snapshot JSONB NOT NULL,
  ALTER COLUMN status TYPE deployment_status USING status::text::deployment_status,
  ALTER COLUMN status SET DEFAULT 'PENDING',
  ALTER COLUMN created_at TYPE TIMESTAMPTZ USING created_at AT TIME ZONE 'UTC',
  ALTER COLUMN started_at TYPE TIMESTAMPTZ USING started_at AT TIME ZONE 'UTC',
  ALTER COLUMN finished_at TYPE TIMESTAMPTZ USING finished_at AT TIME ZONE 'UTC',
  ALTER COLUMN created_at SET DEFAULT NOW();
DROP TYPE status;

ALTER TABLE deployment_results
  ALTER COLUMN started_at TYPE TIMESTAMPTZ USING started_at AT TIME ZONE 'UTC',
  ALTER COLUMN finished_at TYPE TIMESTAMPTZ USING finished_at AT TIME ZONE 'UTC';
ALTER TABLE configuration_backups
  ALTER COLUMN created_at TYPE TIMESTAMPTZ USING created_at AT TIME ZONE 'UTC',
  ALTER COLUMN created_at SET DEFAULT NOW();

-- The new schema stores the owner in networks.user_id. This table is empty,
-- verified above while holding the lock; no membership rows are discarded.
DROP TABLE network_members;
