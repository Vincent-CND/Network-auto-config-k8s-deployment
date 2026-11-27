create table users(
    id serial primary key,
    username text not null unique,
    password text not null unique,
    email text not null unique,
    role text not null,
    is_active boolean not null  
);

create table sessions(
    id serial primary key,
    user_id int references users(id) not null,
    refresh_token text unique not null,
    expire_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
)

create table networks(
    id serial primary key,
    name text not null,
    description text,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
)

create table network_members(
    user_id int primary key references users(id) not null,
    network_id int primary key references networks(id) not null,
    role varchar text not null,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,   
)

create table devices(
    id serial primary key,
    network_id int not null references networks(id),
    hostname text not null unique, 
    ip_address inet not null unique,
    device_type text not null,
    status varchar(20) not null,
    platform varchar(100) not null default 'cisco.ios.ios',
    ssh_port int default 22 not null,
    ssh_username VARCHAR(100) NOT NULL,
    credential_ref VARCHAR(255),
    status device_status NOT NULL DEFAULT 'UNKNOWN',
    last_checked_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP,
)

create table connections (
    id serial primary key,
    network_id int not null references networks(id),
    source_device_id int not null references devices(id),
    source_interface text not null,
    target_device_id int not null references devices(id),
    target_interface text not null
)


CREATE TYPE configuration_type AS ENUM (
    'VLAN',
    'DHCP',
    'OSPF',
    'NTP',
    'ACCESS_PORT',
    'TRUNK_PORT',
    'DEVICE_USER'
);

create table configurations(
    id serial primary key,
    network_id int not null references networks(id),
    created_by int not null references users(id),
    name text not null ,
    configuration_type text not null,
    parameters JSONB not null,
)

CREATE TYPE validation_status AS ENUM (
    'NOT_VALIDATED',
    'VALID',
    'INVALID'
);

create table configuration_targets(
    id serial primary key,
    configuration_id int not null unique references configuration(id),
    device_id int not null unique references devices(id),
    parameters_override JSONB,
    validation_status validation_status NOT NULL DEFAULT 'NOT_VALIDATED',
    validation_errors JSONB,
    validated_at TIMESTAMP,
)


CREATE TYPE status AS ENUM (
    'SUCCESS',
    'FAILED',
    'PENDING',
    'PARTIAL_SUCCESS'
);

create table deployments(
    id serial primary key,
    configuration_id int not null references configuration(id),
    requested_by int not null references users(id),
    status status not null,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    started_at TIMESTAMP,
    finished_at TIMESTAMP, 
)

CREATE TYPE deployment_result_status AS ENUM (
    'PENDING',
    'RUNNING',
    'SUCCESS',
    'FAILED'
);

CREATE TABLE deployment_results (
    id SERIAL PRIMARY KEY,
    deployment_id INTEGER NOT NULL,
    device_id INTEGER NOT NULL,
    device_snapshot JSONB NOT NULL,
    applied_parameters JSONB NOT NULL,
    status deployment_result_status NOT NULL DEFAULT 'PENDING',
    stdout TEXT,
    stderr TEXT,
    started_at TIMESTAMP,
    finished_at TIMESTAMP,

    FOREIGN KEY (deployment_id) REFERENCES deployments(id),
    FOREIGN KEY (device_id) REFERENCES devices(id),

    UNIQUE (deployment_id, device_id)
);

CREATE TYPE backup_type AS ENUM (
    'MANUAL',
    'PRE_DEPLOYMENT',
    'POST_DEPLOYMENT'
);

CREATE TABLE configuration_backups (
    id SERIAL PRIMARY KEY,
    device_id INTEGER NOT NULL,
    deployment_id INTEGER,
    created_by INTEGER NOT NULL,
    backup_type backup_type NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (device_id) REFERENCES devices(id),
    FOREIGN KEY (deployment_id) REFERENCES deployments(id),
    FOREIGN KEY (created_by) REFERENCES users(id),

    CHECK (
        (backup_type = 'MANUAL' AND deployment_id IS NULL)
        OR
        (backup_type IN ('PRE_DEPLOYMENT', 'POST_DEPLOYMENT')
         AND deployment_id IS NOT NULL)
    )
);