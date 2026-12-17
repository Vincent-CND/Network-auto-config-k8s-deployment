import { Request, Response } from "express";
import { deviceAdd_schema, deviceUpdate_schema } from "../validations/schema";
import { CreateDeviceServiceCall, GetDeviceServiceCall, UpdateDeviceServiceCall, DeleteDeviceServiceCall } from "../services/device.service";
import { encryptPassword} from "../utils/encryption";

export const addDevice = async(req: Request, res: Response): Promise<void> => {
    // console.log(req.body)
    const {id} = req.params
    const networkId = Number(id)

    // console.log(req.body)

    const result = deviceAdd_schema.safeParse({...req.body,networkId})
    if (!result.success) {
        res.status(400).json({ message: result.error.issues[0]?.message, errors: result.error.issues })
        return
    }

    const saltRounds = 10
    const sshPassword = await encryptPassword(result.data.sshPassword)

    const {hostname,ipAddress,deviceType,sshUserName,sshPort} = result.data

    // // console.log(networkId,hostname,ipAddress,deviceType,sshUserName,sshPassword,sshPort)

    try {
        const DeviceService = await CreateDeviceServiceCall(networkId,hostname,ipAddress,deviceType,sshUserName,sshPort,sshPassword)
        res.json({DeviceService})
    } catch {
        res.status(500).json({ message: "Could not add device" })
    }    
}


export const getDevice = async(req: Request, res: Response): Promise<void> => {
    const {id} = req.params
    const networkId = Number(id)

    try {
        const getDeviceInfo = await GetDeviceServiceCall(networkId)
        res.json({getDeviceInfo})
    } catch (error) {
        res.json({error})
    }
}

export const updateDevice = async(req: Request, res: Response) => {
    const deviceId = Number(req.params.deviceId)
    if (!Number.isInteger(deviceId) || deviceId < 1 || deviceId > 2147483647) return res.sendStatus(400)

    const result = deviceUpdate_schema.safeParse(req.body)
    if (!result.success) return res.status(400).json({ message: result.error.issues[0]?.message })
    if (Object.keys(result.data).length === 0) return res.status(400).json({ message: "Provide at least one field" })

    try {
        const device = await UpdateDeviceServiceCall(deviceId, res.locals.userId, result.data)
        if (!device) return res.sendStatus(404)
        return res.json({ message: "Device updated" })
    } catch (error) {
        if (error instanceof Error && "sqlState" in error && error.sqlState === "23505") {
            return res.status(409).json({ message: "Hostname or IP already exists in this network" })
        }
        if (error instanceof Error && "column" in error && error.column === "ssh_password_encrypted") {
            return res.status(409).json({ message: "Include sshPassword to update this device" })
        }
        return res.status(500).json({ message: "Could not update device" })
    }
}

export const deleteDevice = async(req: Request, res: Response) => {
    const deviceId = Number(req.params.deviceId)
    if (!Number.isInteger(deviceId) || deviceId < 1 || deviceId > 2147483647) return res.sendStatus(400)

    try {
        const device = await DeleteDeviceServiceCall(deviceId, res.locals.userId)
        if (!device) return res.sendStatus(404)
        return res.json({ message: "Device deleted" })
    } catch (error) {
        if (error instanceof Error && "sqlState" in error && error.sqlState === "23503") {
            return res.status(409).json({ message: "Device is still in use" })
        }
        return res.status(500).json({ message: "Could not delete device" })
    }
}







    

    







    

