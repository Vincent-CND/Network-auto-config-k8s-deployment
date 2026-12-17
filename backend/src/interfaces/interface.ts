export interface regis_type {
    username: string
    password: string,
    email: string
}

export interface login_type {
    username: string,
    password: string
}

export interface networkCreate {
    name: string,
    description: string,
    userId: number
}

export interface deviceAdd {
    hostname: string,
    ipAddress: string,
    deviceType: string,
    sshUserName: string,
    sshPort: number
}