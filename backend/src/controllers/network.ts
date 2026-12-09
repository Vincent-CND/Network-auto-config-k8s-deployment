import { Response,Request } from "express";
import {createNetworkService,getAllNetworkService,getAllNetworkByIdService, fixNetworkService, deleteNetworkService} from "../services/network.service"
import { RawQueryAst } from "@prisma/orm-postgres/relational-core";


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

export const getAllNetworkById = async(req: Request,res: Response) : Promise<void> => {
    const userId = res.locals.userId
    const {id} = req.params

    // console.log(userId,id)

    //call service to get the network by Id Đây chính là logic của route GET /networks.
    if (!Number.isInteger(userId)) {
        res.sendStatus(401)
        return
    }

    const queryNetworksId = await getAllNetworkByIdService(userId,id)

    if(!queryNetworksId) res.json({message: "Cannot found your network"})
    if(queryNetworksId) res.json({queryNetworksId})
}

export const fixNetwork = async (req: Request, res: Response): Promise<void> => {
    const {id} = req.params
    const userId = res.locals.userId
    const {name,description} = req.body ?? {}
    const update: {name? : string , description? : string} = {}

    if(name === undefined && description === null) res.json({message: "at least 1 filed need to be filled"})
    

    if(name !== null) update.name = name
    if(description !== null) update.description = description

    const changes = await fixNetworkService(userId,id,update)

    res.json({changes})
}


export const deleteNetwork = async(req: Request, res: Response) : Promise<void> => {
    const userId = res.locals.userId
    const {id} = req.params

    if (!Number.isInteger(userId)) {
        res.sendStatus(401)
        return
    }

    const deleteCall = await deleteNetworkService(userId,id)

    if(!deleteCall) res.json({message: "Cannot delete network"})
    if(deleteCall) res.json(deleteCall)
}