import { Response,Request } from "express";
import { loginService } from "../services/login.service";

export const login = async (req: Request, res:Response): Promise<void> => {
    const {username,password} = req.body
    
    const loginPromise = await loginService(username,password)

    if (loginPromise === "Incorrect") {
        res.status(401).json({message: "Incorrect username or password."})
        return
    }

    if (!loginPromise) {
        res.status(500).json({message: "Could not create a login session."})
        return
    }
    
    res.json({
        accessToken : loginPromise.genAccessToken,
        refreshToken: loginPromise.genRefreshToken
    })
}



