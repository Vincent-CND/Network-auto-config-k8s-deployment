import { db } from "../prisma/db";
import { and, or } from "@prisma/orm-postgres/orm-client"
import type { Connection_Input} from "../validations/schema";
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
    .select("id", "networkId", "sourceDeviceId", "sourceInterface", "targetDeviceId", "targetInterface")
    .where({ networkId: networkId })
    .all()

    return getConnection
}

// export const patchConnectionService = async(connectionId: Connection_Update_Input["connectionId"],
//     sourceDeviceId?: Connection_Update_Input["sourceDeviceId"],
//     sourceInterface?: Connection_Update_Input["sourceInterface"],
//     targetDeviceId?: Connection_Update_Input["targetDeviceId"],
//     targetInterface?: Connection_Update_Input["targetInterface"]) =>  {

//     if (!connectionId || !Number.isInteger(connectionId) || connectionId < 1 || connectionId > 2147483647) {
//         return "Invalid connection ID"
//     }
//     if (sourceDeviceId === undefined && sourceInterface === undefined &&
//         targetDeviceId === undefined && targetInterface === undefined) {
//         return "Provide at least one field to update"
//     }

//     return db.transaction(async tx => {
//         // 1. Lấy connection hiện tại và khóa dòng này trong lúc sửa.
//         const connection = tx.orm.public.Connections.where({ id: connectionId })
//         const current = await connection.forUpdate().first()

//         if (!current) return "Connection not found"

//         // 2. Trường nào người dùng không gửi thì lấy giá trị cũ trong DB.
//         const updated = {
//             sourceDeviceId: sourceDeviceId ?? current.sourceDeviceId,
//             sourceInterface: sourceInterface?.trim() ?? current.sourceInterface,
//             targetDeviceId: targetDeviceId ?? current.targetDeviceId,
//             targetInterface: targetInterface?.trim() ?? current.targetInterface
//         }

//         // 3. Hai thiết bị phải khác nhau, cùng network và chưa bị xóa.
//         if (updated.sourceDeviceId === updated.targetDeviceId) {
//             return "Source and target must be different devices"
//         }

//         const deviceIds = [updated.sourceDeviceId, updated.targetDeviceId]
//         const devices = await tx.orm.public.Devices
//             .select("id")
//             .where({ networkId: current.networkId })
//             .where(device => device.id.in(deviceIds))
//             .where(device => device.deletedAt.isNull())
//             .orderBy(device => device.id.asc())
//             .forUpdate()
//             .all()

//         if (devices.length !== 2) {
//             return "Both devices must belong to this network and be active"
//         }

//         // 4. Chỉ kiểm tra cổng của các connection khác trên hai thiết bị này.
//         const otherConnections = await tx.orm.public.Connections
//             .where({ networkId: current.networkId })
//             .where(c => c.id.neq(connectionId))
//             .where(c => or(c.sourceDeviceId.in(deviceIds), c.targetDeviceId.in(deviceIds)))
//             .all()

//         // Gi0/1 và GigabitEthernet0/1 trên cùng thiết bị là một cổng.
//         function portName(deviceId: number, name: string) {
//             const shortName = name.trim().toLowerCase()
//                 .replace("fastethernet", "fa")
//                 .replace("tengigabitethernet", "te")
//                 .replace("gigabitethernet", "gi")
//                 .replace("ethernet", "eth")
//                 .replace("serial", "se")
//             return deviceId + "/" + shortName
//         }

//         const source = portName(updated.sourceDeviceId, updated.sourceInterface)
//         const target = portName(updated.targetDeviceId, updated.targetInterface)

//         for (const other of otherConnections) {
//             const otherSource = portName(other.sourceDeviceId, other.sourceInterface)
//             const otherTarget = portName(other.targetDeviceId, other.targetInterface)

//             if (source === otherSource || source === otherTarget) return "Interface is already in use"
//             if (target === otherSource || target === otherTarget) return "Interface is already in use"
//         }

//         // 5. Lưu và trả về connection sau khi sửa.
//         return connection.update(updated)
//     })
// }

export const deleteConnectionService = async(connectionId: number) => {
    const deleteDataDB = await db.orm.public.Connections.where({id: connectionId}).delete()

    return deleteDataDB
}
