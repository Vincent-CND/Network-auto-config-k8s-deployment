CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL DEFAULT 'USER',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    CHECK (role IN ('ADMIN', 'USER'))
);


CREATE TABLE sessions (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id),
    refresh_token TEXT UNIQUE NOT NULL,
    expire_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    revoked_at TIMESTAMPTZ
);


CREATE TABLE networks (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id),
    name TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


CREATE TABLE devices (
    id SERIAL PRIMARY KEY,
    network_id INT NOT NULL REFERENCES networks(id),
    hostname TEXT NOT NULL,
    ip_address INET NOT NULL,
    device_type TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'UNKNOWN',
    platform VARCHAR(100) NOT NULL DEFAULT 'cisco.ios.ios',
    ssh_port INT NOT NULL DEFAULT 22,
    ssh_username VARCHAR(100) NOT NULL,
    ssh_password_encrypted TEXT NOT NULL,
    last_checked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,

    UNIQUE (network_id, hostname),
    UNIQUE (network_id, ip_address),

    CHECK (ssh_port BETWEEN 1 AND 65535)
);


CREATE TABLE connections (
    id SERIAL PRIMARY KEY,
    network_id INT NOT NULL REFERENCES networks(id),
    source_device_id INT NOT NULL REFERENCES devices(id),
    source_interface TEXT NOT NULL,
    target_device_id INT NOT NULL REFERENCES devices(id),
    target_interface TEXT NOT NULL,

    CHECK (source_device_id <> target_device_id),

    UNIQUE (
        network_id,
        source_device_id,
        source_interface,
        target_device_id,
        target_interface
    )
);


CREATE TYPE configuration_type AS ENUM (
    'VLAN',
    'DHCP',
    'OSPF',
    'NTP',
    'ACCESS_PORT',
    'TRUNK_PORT',
    'DEVICE_USER'
);


CREATE TABLE configurations (
    id SERIAL PRIMARY KEY,
    network_id INT NOT NULL REFERENCES networks(id),
    created_by INT NOT NULL REFERENCES users(id),
    name TEXT NOT NULL,
    configuration_type configuration_type NOT NULL,
    parameters JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (jsonb_typeof(parameters) = 'object')
);


CREATE TYPE validation_status AS ENUM (
    'NOT_VALIDATED',
    'VALID',
    'INVALID'
);


CREATE TABLE configuration_targets (
    id SERIAL PRIMARY KEY,
    configuration_id INT NOT NULL REFERENCES configurations(id),
    device_id INT NOT NULL REFERENCES devices(id),
    parameters_override JSONB,
    validation_status validation_status NOT NULL DEFAULT 'NOT_VALIDATED',
    validation_errors JSONB,
    validated_at TIMESTAMPTZ,

    UNIQUE (configuration_id, device_id),

    CHECK (jsonb_typeof(parameters_override) = 'object')
);


CREATE TYPE deployment_status AS ENUM (
    'PENDING',
    'RUNNING',
    'SUCCESS',
    'FAILED',
    'PARTIAL_SUCCESS'
);


CREATE TABLE deployments (
    id SERIAL PRIMARY KEY,
    configuration_id INT NOT NULL REFERENCES configurations(id),
    requested_by INT NOT NULL REFERENCES users(id),
    configuration_snapshot JSONB NOT NULL,
    status deployment_status NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    started_at TIMESTAMPTZ,
    finished_at TIMESTAMPTZ
);


CREATE TYPE deployment_result_status AS ENUM (
    'PENDING',
    'RUNNING',
    'SUCCESS',
    'FAILED'
);


CREATE TABLE deployment_results (
    id SERIAL PRIMARY KEY,
    deployment_id INT NOT NULL REFERENCES deployments(id),
    device_id INT NOT NULL REFERENCES devices(id),
    device_snapshot JSONB NOT NULL,
    applied_parameters JSONB NOT NULL,
    status deployment_result_status NOT NULL DEFAULT 'PENDING',
    stdout TEXT,
    stderr TEXT,
    started_at TIMESTAMPTZ,
    finished_at TIMESTAMPTZ,

    UNIQUE (deployment_id, device_id)
);


CREATE TYPE backup_type AS ENUM (
    'MANUAL',
    'PRE_DEPLOYMENT',
    'POST_DEPLOYMENT'
);


CREATE TABLE configuration_backups (
    id SERIAL PRIMARY KEY,
    device_id INT NOT NULL REFERENCES devices(id),
    deployment_id INT REFERENCES deployments(id),
    created_by INT NOT NULL REFERENCES users(id),
    backup_type backup_type NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (
        (backup_type = 'MANUAL' AND deployment_id IS NULL)
        OR
        (
            backup_type IN ('PRE_DEPLOYMENT', 'POST_DEPLOYMENT')
            AND deployment_id IS NOT NULL
        )
    )
);
