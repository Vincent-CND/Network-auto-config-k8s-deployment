import { Response,Request } from "express";
import {user} from "../interfaces/interface"
import { loginService } from "../services/login.service";

export const login = async (req: Request, res:Response): Promise<void> => {
    const {username,password,email} : user = req.body
    
    const loginPromise = await loginService(username,password)

    // console.log("return from service",loginPromise)

    if(loginPromise === "Incorrect") res.json({message: "Incorrect Password"})
    
    res.json({
        accessToken : loginPromise?.genAccessToken,
        refreshToken: loginPromise?.genRefreshToken
    })
}



