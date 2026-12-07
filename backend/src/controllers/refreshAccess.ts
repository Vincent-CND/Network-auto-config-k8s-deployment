import { Request,Response } from "express";
import { refreshAccessService } from "../services/refreshAccess.service";

export const refreshAccess = async(req: Request, res: Response): Promise<void> => {
    const {token} = req.body

    const newAccessToken = await refreshAccessService(token) 

    console.log(newAccessToken)

    res.json({newAccessToken})
    // if(!newAccessToken) res.json({message: "please log in again"})
    
    // res.json({newAccessToken})
    // console.log(newAccessToken)
    //
}