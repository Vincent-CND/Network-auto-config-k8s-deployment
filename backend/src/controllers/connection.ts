import { Response,Request } from "express";
import { Connection_schema } from "../validations/schema";
import {postConnectionService} from "../services/connection.service"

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