import { db } from "../prisma/db";
import type {Configuration_Create_Input} from "../validations/schema";
import { deviceCapabilities } from "../config/deviceCapability";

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