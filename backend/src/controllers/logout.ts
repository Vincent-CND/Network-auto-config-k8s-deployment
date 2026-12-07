import {Request, Response} from "express";
import {revokeToken} from "../services/logout.service"
import {hashToken} from "../utils/tokenGenerator";
import {revokeToken} from "../services/logout.service";

export const logout = async(req: Request, res: Response): Promise<void> => {

    //receive refresh token , hash and set the revoked
    // const clientReToken = req.body.token

        const clientReToken = req.body?.token 
        // console.log("refresh token ",clientReToken)
    
        if(!clientReToken && typeof clientReToken !== "string") res.sendStatus(400)
        
        
        const clientHashToken = hashToken(clientReToken)

        //take the hash token then pass it to the function to query the token to db
        const loginResult = await revokeToken(clientHashToken)

        if(!loginResult) res.json({message: "Cannot logout"})
        if(loginResult) res.json({message: "Bye Bye"})
        

}
