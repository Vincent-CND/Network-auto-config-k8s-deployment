import { Request,Response } from "express";
import { fetchUserInfo } from "../services/info.service";

export const info = async(req: Request,res: Response): Promise<void> => {
    console.log("pass next function")


    const userId = res.locals.userId

    const info = await fetchUserInfo(userId)


    
    console.log(info)

    if (!info || info === "User not found") {
        res.status(404).json({ message: "User not found" })
        return
    }
    res.json({ message: info })
    //create a function that can check the token from client from the services
}
