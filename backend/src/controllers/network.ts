import { Response,Request } from "express";
import {createNetworkService,getAllNetworkService} from "../services/network.service"


export const createNetwork = async(req: Request, res: Response): Promise<void> => {
    const {name,description} = req.body
    const userId = res.locals.userId

    
    if (
    typeof name !== "string" || name.trim() === "" ||
    typeof description !== "string" || description.trim() === ""
    ) {
    res.status(400).json({ message: "Please fill in both name and description" })
    return
    }

    //call the service to create the new network

    const createNetCall = await createNetworkService(name,description,userId)
    
    if(!createNetCall) res.sendStatus(500)
    if(createNetCall) res.json({message: "Created Successfully"})
}

export const getAllNetwork = async(req: Request, res: Response): Promise<void> => {
    const userId = res.locals.userId
    if (!Number.isInteger(userId)) {
        res.sendStatus(401)
        return
    }

    const networks = await getAllNetworkService(userId)
    
    res.json(networks)
}
