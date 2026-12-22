import {db} from "../prisma/db"
import type { Device_Input, Device_Update } from "../validations/schema"
import { encryptPassword } from "../utils/encryption"

export const CreateDeviceServiceCall  = async(
    networkId: Device_Input["networkId"],
    hostname: Device_Input["hostname"],
    ipAddress: Device_Input["ipAddress"],
    deviceType: Device_Input["deviceType"],
    sshUserName: Device_Input["sshUserName"],
    sshPort: Device_Input["sshPort"],
    sshPassword: Device_Input["sshPassword"],
) => {
    const deviceDataDB = await db.orm.public.Devices.create({
        networkId: networkId,
        hostname: hostname,
        ipAddress: ipAddress,
        deviceType: deviceType,
        sshUsername: sshUserName,
        sshPort: sshPort,
        sshPasswordEncrypted: sshPassword
    })

    console.log("this is error from db ",deviceDataDB)
    if(!deviceDataDB) return "Cannot insert data to db"

    return deviceDataDB

    // if(!deviceDataDB) return "Cannot insert data to db"
    
}

export const GetDeviceServiceCall = (networkid: Device_Input["networkId"]) => {
    const getDeviceDataDB = db.orm.public.Devices.where({networkId:networkid}).select("id", "hostname", "ipAddress", "deviceType", "sshPort", "sshUsername").all()

    if(!getDeviceDataDB) return "don't find any info about all device depending on network id"

    return getDeviceDataDB
}

const userDevice = (deviceId: number, userId: number) => db.orm.public.Devices
    .where({ id: deviceId })
    .where(device => device.network.some(network => network.userId.eq(userId)))
    .select("id")

export const UpdateDeviceServiceCall = (deviceId: number, userId: number, data: Device_Update) => {
    const updates: {
        hostname?: string, ipAddress?: string, deviceType?: string,
        sshUsername?: string, sshPort?: number, sshPasswordEncrypted?: string
    } = {}
    if (data.hostname !== undefined) updates.hostname = data.hostname
    if (data.ipAddress !== undefined) updates.ipAddress = data.ipAddress
    if (data.deviceType !== undefined) updates.deviceType = data.deviceType
    if (data.sshUserName !== undefined) updates.sshUsername = data.sshUserName
    if (data.sshPort !== undefined) updates.sshPort = data.sshPort
    if (data.sshPassword !== undefined) updates.sshPasswordEncrypted = encryptPassword(data.sshPassword)

    return userDevice(deviceId, userId).update({ ...updates, updatedAt: new Date() })
}

export const DeleteDeviceServiceCall = (deviceId: number, userId: number) => {
    return userDevice(deviceId, userId).delete()
}
