import { Connection } from "pg"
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

export const deviceUpdate_schema = deviceAdd_schema.omit({ networkId: true }).extend({
    sshUserName: z.string().min(1).max(100),
    sshPort: z.number().int().min(1).max(65535),
}).partial().strict()

export const Connection_schema = z.object({    
    userId: z.number().positive().optional(),
    networkId: z.number().positive().optional(),
    sourceDeviceId : z.number().int().positive(),
    targetDeviceId : z.number().int().positive(),
    sourceInterface: z.string().trim().regex( /^(FastEthernet|Fa|GigabitEthernet|Gi|TenGigabitEthernet|Te|Ethernet|Eth|Serial|Se)\d+(\/\d+){1,2}$/i,"Invalid interface format"),
    targetInterface: z.string().trim().regex( /^(FastEthernet|Fa|GigabitEthernet|Gi|TenGigabitEthernet|Te|Ethernet|Eth|Serial|Se)\d+(\/\d+){1,2}$/i,"Invalid interface format")
})


export const connectionUpdateSchema = z.object({
    connectionId: z.number().positive(),
    sourceDeviceId: Connection_schema.shape.sourceDeviceId,
    sourceInterface: Connection_schema.shape.sourceInterface,
    targetDeviceId: Connection_schema.shape.targetDeviceId,
    targetInterface: Connection_schema.shape.targetInterface
})
.partial()
.strict()
.refine(data => Object.keys(data).length > 0, {
    message: "At least one field must be provided"
});



export const vlanParametersSchema = z.object({
    vlanId: z.number().int().min(1).max(4094),
    vlanName: z.string().trim().min(1).max(32)
        .regex(/^[a-zA-Z0-9_-]+$/)
}).strict();


export const accessPortParametersSchema = z.object({
    vlanId: vlanParametersSchema.shape.vlanId,
    interfaces: z.array(z.string().trim().regex(/^(FastEthernet|Fa|GigabitEthernet|Gi|TenGigabitEthernet|Te|Ethernet|Eth)\d+(\/\d+){1,2}$/i,"Invalid interface format")).min(1)
}).strict();

export const trunkPortParametersSchema = z.object({
    interfaces: z.array(z.string().trim().regex(/^(FastEthernet|Fa|GigabitEthernet|Gi|TenGigabitEthernet|Te|Ethernet|Eth)\d+(\/\d+){1,2}$/i,"Invalid interface format")).min(1),

    allowedVlans: z.array(
        vlanParametersSchema.shape.vlanId
    ).min(1),

    nativeVlan: vlanParametersSchema.shape.vlanId.optional()
}).strict();



export const subnetMaskSchema = z.ipv4().refine(mask => {
    const binary = mask
        .split(".")
        .map(octet => Number(octet).toString(2).padStart(8, "0"))
        .join("");

    return /^1*0*$/.test(binary);
}, {
    message: "Invalid subnet mask"
});


export const dhcpParametersSchema = z.object({
    poolName: z.string().trim().min(1)
        .regex(/^[a-zA-Z0-9_-]+$/),

    network: z.ipv4(),

    subnetMask: subnetMaskSchema,

    gateway: z.ipv4(),

    dnsServer: z.ipv4(),

    excludedAddresses: z.array(z.ipv4()).optional()
}).strict();


export const ospfParametersSchema = z.object({
    processId: z.number().int().min(1).max(65535),

    networks: z.array(
        z.object({
            network: z.ipv4(),
            wildcard: z.ipv4(),
            area: z.number().int().min(0).max(4294967295)
        }).strict()
    ).min(1)
}).strict();


export const ntpParametersSchema = z.object({
    server: z.ipv4()
}).strict();


export const configurationBaseSchema = z.object({
    name: z.string().trim().min(1),

    deviceIds: z.array(
        z.number().int().positive()
    ).min(1)
}).strict();


export const configurationCreateSchema = z.discriminatedUnion(
    "configurationType",
    [
        configurationBaseSchema.extend({
            configurationType: z.literal("VLAN"),
            parameters: vlanParametersSchema
        }),

        configurationBaseSchema.extend({
            configurationType: z.literal("ACCESS_PORT"),
            parameters: accessPortParametersSchema
        }),

        configurationBaseSchema.extend({
            configurationType: z.literal("TRUNK_PORT"),
            parameters: trunkPortParametersSchema
        }),

        configurationBaseSchema.extend({
            configurationType: z.literal("DHCP"),
            parameters: dhcpParametersSchema
        }),

        configurationBaseSchema.extend({
            configurationType: z.literal("OSPF"),
            parameters: ospfParametersSchema
        }),

        configurationBaseSchema.extend({
            configurationType: z.literal("NTP"),
            parameters: ntpParametersSchema
        })
    ]
);

export const configurationValidationSchema = z.object({
    configurationIds: z.array(
        z.number().int().positive()
    ).min(1)
}).strict();

// ID trên URL là chuỗi. Giới hạn trên tương ứng với kiểu INTEGER trong PostgreSQL.
export const deploymentRouteIdSchema = z.string()
    .regex(/^[1-9]\d*$/)
    .transform(Number)
    .pipe(z.int32().positive());

// Các bộ lọc đều tùy chọn để các request GET cũ vẫn hoạt động.
export const deploymentHistorySchema = z.object({
    configurationId: deploymentRouteIdSchema.optional(),
    status: z.enum(["PENDING", "RUNNING", "SUCCESS", "PARTIAL_SUCCESS", "FAILED"]).optional(),
    from: z.iso.datetime({ offset: true }).transform(value => new Date(value)).optional(),
    page: deploymentRouteIdSchema.pipe(z.number().max(1_000_000)).optional(),
    pageSize: deploymentRouteIdSchema.pipe(z.number().max(100)).optional()
}).strict();

export type DeploymentHistoryQuery = z.infer<typeof deploymentHistorySchema>;

export const deploymentParamsSchema = z.object({
    networkId: z.coerce.number().int().positive()
}).strict();


export const deploymentCreateSchema = z.object({
    configurationIds: z.array(
        z.number().int().positive()
    )
    .min(1, "At least one configuration is required")
    .refine(
        ids => new Set(ids).size === ids.length,
        { message: "Duplicate configuration IDs are not allowed" }
    )
}).strict();



export type Register_Input = z.infer<typeof register_schema>;
export type Login_Input = z.infer<typeof login_schema>;
export type Network_Input = z.infer<typeof networkCreate_schema>;
export type Device_Input = z.infer<typeof deviceAdd_schema>;
export type Device_Update = z.infer<typeof deviceUpdate_schema>;
export type Connection_Input = z.infer<typeof Connection_schema>;
export type Connection_Update_Input = z.infer<typeof connectionUpdateSchema>
export type Configuration_Create_Input = z.infer<typeof configurationCreateSchema>;
export type Configuration_Validation_Input = z.infer<typeof configurationValidationSchema>;
export type Deployment_Create_Input = z.infer<typeof deploymentCreateSchema>

