import { Response,Request } from "express";
import { Connection_schema, connectionUpdateSchema } from "../validations/schema";
import {postConnectionService,getConnectionSerivce,deleteConnectionService} from "../services/connection.service"

export const postConnection = async(req: Request,res: Response): Promise<void> => {
    const {netId} = req.params
    const {sourceDeviceId,sourceInterface,targetDeviceId,targetInterface} = req.body
    const userId = res.locals.userId

    const networkId = Number(netId)
    
    //validataion 
    const result = Connection_schema.safeParse(req.body)
    console.log(result)
    if(result.success !== true) res.json({message: "Invalid structure of body"})


    //call the service to add those data to db
    const addConnection = await postConnectionService(networkId,sourceDeviceId,sourceInterface,targetDeviceId,targetInterface,userId)
    
    res.json({addConnection})
}

export const getConnection = async(req: Request, res: Response) : Promise<void> => {
    const {netId} = req.params
    const networkId = Number(netId)

    //call the service to get db

    const getConnection = await getConnectionSerivce(networkId)

    if(!getConnection) res.json({message: "Cannot find any connection"})

    res.json({getConnection})
}

// export const patchConnection = async(req: Request, res: Response): Promise<void> => {
//     const {Id} = req.params
//     const connectionId = Number(Id)
//     const {sourceDeviceId,sourceInterface,targetDeviceId,targetInterface} = req.body 
//     const data = connectionUpdateSchema.safeParse(req.body)

//     if(data.success !== true) res.json({message: "Invalid Structure of Data"})
    
//     //call the service
//     const patchConnectionCall = patchConnectionService(connectionId,sourceDeviceId,sourceInterface,targetDeviceId,targetInterface)

    

// }   

export const deleteConnection = async(req: Request, res: Response) : Promise<void> => {
    const {Id} = req.params
    const connectionId = Number(Id)
    //call the service to delete

    const deleteConnectionCall = await deleteConnectionService(connectionId)

    if(!deleteConnection) res.json({message: "Cannot delete this connection"})
    
    console.log(deleteConnectionCall)

    res.json({deleteConnectionCall})
}