import { db } from "../prisma/db";
import {
    configurationCreateSchema,
    type Configuration_Create_Input,
    type Configuration_Validation_Input
} from "../validations/schema";
import { deviceCapabilities } from "../config/deviceCapability";
import { checkConfigurationConflict } from "../utils/configurationValidator";

export const postConfigurationService = async (networkId: number,userId: number,data: Configuration_Create_Input) => {

    const { name, configurationType, parameters, deviceIds } = data;
    const networkOwner = await db.orm.public.Networks
        .select("id")
        .where({
            id: networkId,
            userId: userId
        })
        .first();

    if (!networkOwner) return "Cannot find the network";

    const uniqueDeviceId = [...new Set(deviceIds)];
    const devices = await db.orm.public.Devices
        .select("id", "hostname", "deviceType")
        .where({ networkId })
        .where(d => d.id.in(uniqueDeviceId))
        .where(d => d.deletedAt.isNull())
        .all();

    if (devices.length !== uniqueDeviceId.length)
        return "One or more devices are invalid";

    const supportedTypes = deviceCapabilities[configurationType];
    const invalidDevice = devices.filter(
        device => !supportedTypes.includes(device.deviceType)
    );

    if (invalidDevice.length > 0)
        return "One or more devices do not support this configuration";

    return await db.transaction(async (tx) => {

        const ConfigInsert = await tx.orm.public.Configurations.create({
            networkId,
            createdBy: userId,
            name,
            configurationType,
            parameters
        });

        const targets = await tx.orm.public.ConfigurationTargets
            .createAll(
                uniqueDeviceId.map(deviceId => ({
                    configurationId: ConfigInsert.id,
                    deviceId
                }))
            );


        return {
            configuration: ConfigInsert,
            targets
        };
    });
};

export const getConfigurationService = async (networkId: number,userId: number) => {

    // Step 1: Check network ownership
    const networkOwner = await db.orm.public.Networks
        .select("id")
        .where({
            id: networkId,
            userId
        })
        .first();

    if (!networkOwner) return null;


    // Step 2: Get configurations
    const configurations = await db.orm.public.Configurations
        .where({ networkId })
        .all();

    if (configurations.length === 0) return [];


    // Step 3: Get configuration IDs
    const configurationIds = configurations.map(config => config.id);


    // Step 4: Get targets
    const targets = await db.orm.public.ConfigurationTargets
        .where(t => t.configurationId.in(configurationIds))
        .all();


    // Step 5: Combine and return
    return configurations.map(config => ({
        ...config,
        targets: targets.filter(
            target => target.configurationId === config.id
        )
    }));
};


export const deleteConfigurationService = async (configurationId: number,userId: number) => {

    return await db.transaction(async (tx) => {

        // Step 1: Check configuration existence
        const configuration = await tx.orm.public.Configurations
            .select("id", "networkId")
            .where({ id: configurationId })
            .first();

        if (!configuration) return "NOT_FOUND";


        // Step 2: Check network ownership
        const networkOwner = await tx.orm.public.Networks
            .select("id")
            .where({
                id: configuration.networkId,
                userId
            })
            .first();

        if (!networkOwner) return "NOT_FOUND";


        // Step 3: Check existing deployments
        const existingDeployment = await tx.orm.public.Deployments
            .select("id")
            .where({ configurationId })
            .first();

        if (existingDeployment) return "HAS_DEPLOYMENTS";


        // Step 4: Delete configuration targets
        await tx.orm.public.ConfigurationTargets
            .where({ configurationId })
            .deleteAll();


        // Step 5: Delete configuration
        const deletedConfiguration = await tx.orm.public.Configurations
            .where({ id: configurationId })
            .deleteFirst();

        if (!deletedConfiguration) {
            throw new Error("Configuration could not be deleted");
        }

        return "SUCCESS";
    });
};


export const validateConfigurationService = async (
    networkId: number, userId: number, data: Configuration_Validation_Input
) => db.transaction(async tx => {
    const batch = await validateConfigurationBatch(tx.orm, networkId, userId, data);
    return batch?.validation ?? null;
});

// Deployment uses the same rows that were validated, inside its own transaction.
export const validateConfigurationBatch = async (
    orm: typeof db.orm, networkId: number, userId: number, data: Configuration_Validation_Input
) => {
    const configurationIds = [...new Set(data.configurationIds)];


    // Step 1: Check network ownership
    const networkOwner = await orm.public.Networks
        .select("id")
        .where({
            id: networkId,
            userId
        })
        .first();

    if (!networkOwner) return null;


    // Step 2: Get configurations
    const configurations = await orm.public.Configurations
        .where({ networkId })
        .where(c => c.id.in(configurationIds))
        .all();

    if (configurations.length !== configurationIds.length)
        return null;


    // Step 3: Get configuration targets
    const targets = await orm.public.ConfigurationTargets
        .where(t => t.configurationId.in(configurationIds))
        .all();


    // Step 4: Get target devices
    const deviceIds = [...new Set(
        targets.map(target => target.deviceId)
    )];

    const devices = deviceIds.length === 0
        ? []
        : await orm.public.Devices
            .select("id", "hostname", "deviceType")
            .where({ networkId })
            .where(d => d.id.in(deviceIds))
            .where(d => d.deletedAt.isNull())
            .all();


    // Step 5: Validate each target
    const results = targets.map(target => {

        const errors: string[] = [];

        const configuration = configurations.find(
            config => config.id === target.configurationId
        );

        const device = devices.find(
            d => d.id === target.deviceId
        );

        if (!device) {
            errors.push("Device not found or deleted");
        }

        if (target.parametersOverride != null) {
            errors.push("Parameter overrides are not supported yet");
        }

        const parsed = configurationCreateSchema.safeParse({
            name: configuration?.name,
            configurationType: configuration?.configurationType,
            parameters: configuration?.parameters,
            deviceIds: [target.deviceId]
        });

        if (!parsed.success) {
            errors.push("Invalid configuration parameters");

            return {
                target,
                data: null,
                errors
            };
        }

        const supportedTypes: readonly string[] =
            deviceCapabilities[parsed.data.configurationType];

        if (device && !supportedTypes.includes(device.deviceType)) {
            errors.push("Device does not support this configuration");
        }

        return {
            target,
            data: parsed.data,
            errors
        };
    });


    // Step 6: Check configuration conflicts
    for (const current of results) {

        if (!current.data) continue;

        for (const other of results) {

            if (!other.data) continue;

            // Skip itself
            if (current.target.id === other.target.id)
                continue;

            // Only compare configurations on the same device
            if (current.target.deviceId !== other.target.deviceId)
                continue;

            current.errors.push(
                ...checkConfigurationConflict(
                    current.data,
                    other.data
                )
            );
        }
    }


    // Step 7: Check configurations without targets
    const missingTargets = configurationIds.filter(
        id => !targets.some(target => target.configurationId === id)
    );


    // Step 8: Update validation results
    const updatedTargets = [];

    for (const result of results) {

        const errors = [...new Set(result.errors)];

        const updatedTarget =
            await orm.public.ConfigurationTargets
                .where({ id: result.target.id })
                .update({
                    validationStatus: errors.length === 0
                        ? "VALID"
                        : "INVALID",

                    validationErrors: errors.length === 0
                        ? null
                        : errors,

                    validatedAt: new Date()
                });

        if (!updatedTarget) {
            throw new Error("Cannot update validation result");
        }

        updatedTargets.push(updatedTarget);
    }

    return {
        configurations,
        targets,
        validation: {
            valid: missingTargets.length === 0 && results.every(result => result.errors.length === 0),
            missingTargets,
            results: updatedTargets
        }
    };
};
