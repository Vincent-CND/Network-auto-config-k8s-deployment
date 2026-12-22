import { Request,Response,NextFunction } from "express";
import {env} from "../config/env"
import  jwt  from "jsonwebtoken";
import { login_schema } from "../validations/schema"

export const validateCredential = (req: Request,res: Response,next: NextFunction): void => {
    const result = login_schema.safeParse(req.body)
    if (!result.success || !result.data.username.trim()) {
        res.status(400).json({message: "Enter a username and password."})
        return;
    }
    req.body.username = result.data.username.trim()
    next()
}

export const accessTokenValidate = (req: Request, res: Response, next: NextFunction): void => {
    const header = req.headers.authorization
        
    const clientToken = header?.split(' ')[1]
 
    if (!clientToken || !env.ACCESS_TOKEN) {
        res.sendStatus(401)
        return
    }
   
    try {
        const tokenVerify = jwt.verify(clientToken,env.ACCESS_TOKEN)

        if (typeof tokenVerify === "string" || !Number.isInteger(tokenVerify.userId)) {
            res.sendStatus(401)
            return
        }
        res.locals.userId = tokenVerify.userId

        next()
        
    } catch (error) {
        console.log(error)
        res.sendStatus(401)
    }
}

export const refreshTokenValidate = (req: Request,res: Response,next: NextFunction): void => {
    const {token} = req.body
    
    if(!token || token === "" || typeof token !== "string") res.sendStatus(401)

    const verifyCheckPoint = jwt.verify(token,env.REFRESH_TOKEN,(error,data) => {
        if(error) res.sendStatus(403)
        
        console.log(data)
        next()
    })
    

}
