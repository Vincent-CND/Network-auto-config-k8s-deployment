import { Response,Request } from "express";
import {refTokenQuery} from "../services/refresh.service"

export const refreshTokenValidate = async(req: Request,res: Response) => {
    //create an function to send the refresh token to service and query that

    const clientReToken = req.body?.token 
    // console.log("refresh token ",clientReToken)

    if(!clientReToken) res.sendStatus(400)
    
    if(clientReToken){
        const newClientAccessToken =  await refTokenQuery(clientReToken) //call the service
        res.json({newClientAccessToken})
    }  
    
}