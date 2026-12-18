import { db } from "../prisma/db";
import { and, or } from "@prisma/orm-postgres/orm-client"
import type { Connection_Input } from "../validations/schema";
import { get } from "http";

export const postConnectionService = async(networkId: Connection_Input["networkId"],
    sourceDeviceId: Connection_Input["sourceDeviceId"],
    sourceInterface: Connection_Input["sourceInterface"],
    targetDeviceId: Connection_Input["targetDeviceId"],
    targetInterface: Connection_Input["targetInterface"],
    userId: Connection_Input["userId"]) => {

    //check the network table to validate whether userId and networkId
    //check the devices table to valide the source and target Id belonging to that
    //check the existing connections before adding those data to the table 

    const validateNetwork = await db.orm.public.Networks.select("id","userId").where({
        id: networkId,
        userId: userId
    }).first()

    if(!validateNetwork) return "Cannot found the matching network"


    const validateDevice = await db.orm.public.Devices
    .where({networkId: networkId})
    .where(device => device.id.in([sourceDeviceId,targetDeviceId]))
    .where(device => device.deletedAt.isNull())
    .all()

    if(!validateDevice) return "cannot found any previous which added to network"


    const validateConnection = await db.orm.public.Connections
    .select("id")
    .where({ networkId })
    .where(c => or(
        and(
            c.sourceDeviceId.eq(sourceDeviceId),
            c.sourceInterface.eq(sourceInterface),
        ),
        and(
            c.targetDeviceId.eq(sourceDeviceId),
            c.targetInterface.eq(sourceInterface),
        ),
        and(
            c.sourceDeviceId.eq(targetDeviceId),
            c.sourceInterface.eq(targetInterface),
        ),
        and(
            c.targetDeviceId.eq(targetDeviceId),
            c.targetInterface.eq(targetInterface),
        ),
    ))
    .first();

    if (validateConnection) {
        return "Interface is already in use";
    }

    const addConnection = await db.orm.public.Connections.create({
        networkId: networkId,
        sourceDeviceId: sourceDeviceId,
        sourceInterface: sourceInterface,
        targetDeviceId: targetDeviceId,
        targetInterface: targetInterface
    })

    if(!addConnection) return "cannot add the connection to db"

    return addConnection
}

export const getConnectionSerivce = async(networkId: Connection_Input["networkId"]) => {
    const getConnection = await db.orm.public.Connections
    .select("networkId", "sourceDeviceId", "sourceInterface", "targetDeviceId", "targetInterface")
    .where({ networkId: networkId })
    .all()

    return getConnection
}