import { Request,Response,NextFunction } from "express";
import {env} from "../config/env"
import  jwt  from "jsonwebtoken";
import {credential} from "../interfaces/interface"
import { error } from "console";

export const validateCredential = (req: Request,res: Response,next: NextFunction): void => {
    const {username,password}: credential = req.body
    
    // //check if username and password 
    if(!username || !password) res.json({message: "Missing field"})

    if (!username.trim()) {
     res.status(400).json({
            message: "Fields cannot be empty"
        });
        return;
    }
    
    //invalid data type check
    if(typeof username !== "string" || typeof password !== "string") res.json({message: "Invalid data type"})

    //check structure of email

    req.body.username = username.trim()
    next()
}

export const accessTokenValidate = (req: Request, res: Response, next: NextFunction): void => {
    const header = req.headers.authorization
        
    const clientToken = header.split(' ')[1]
 
    if (!clientToken) res.status(401)
   
    try {
        const tokenVerify = jwt.verify(clientToken,env.ACCESS_TOKEN)

        if(!tokenVerify) res.status(401)

        if (tokenVerify) {
            res.locals.userId = tokenVerify.userId
        }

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