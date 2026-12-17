import {z} from "zod"

export const register_schema = z.object({
    username: z.string().min(1,"Name is required"),
    password: z.string().min(1,"Password is required"),
    email: z.email()
})

export const login_schema = z.object({
    username: z.string().min(1,"Missing user name"),
    password: z.string().min(1,"Missing password")
})

export const networkCreate_schema = z.object({
    name: z.string().min(1,"Missing network name"),
    description: z.string().min(1,"Missing network name"),
    userId: z.number().positive()
})

export const deviceAdd_schema = z.object({
    networkId: z.number().positive(),
    hostname: z.string().min(5,"hostname is required"),
    ipAddress: z.ipv4(),
    deviceType: z.string(),
    sshUserName: z.string(),
    sshPassword: z.string().min(1,"SSH password is required"),
    sshPort: z.number().positive(),
})

export type Register_Input = z.infer<typeof register_schema>;
export type Login_Input = z.infer<typeof login_schema>;
export type Network_Input = z.infer<typeof networkCreate_schema>;
export type Device_Input = z.infer<typeof deviceAdd_schema>;

export const deviceUpdate_schema = deviceAdd_schema.omit({ networkId: true }).extend({
    sshUserName: z.string().min(1).max(100),
    sshPort: z.number().int().min(1).max(65535),
}).partial().strict()

export type Device_Update = z.infer<typeof deviceUpdate_schema>;
