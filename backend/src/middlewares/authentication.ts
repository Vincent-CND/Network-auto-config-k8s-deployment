import { Request,Response,NextFunction } from "express";
import {env} from "../config/env"
import  jwt  from "jsonwebtoken";
import { Console } from "console";
import {credential} from "../interfaces/interface"

export const validateCredential = (req: Request,res: Response,next: NextFunction): void => {
    const {username,password,email}: credential = req.body
    
    // //check if username and password 
    if(!username || !password || !email) res.json({message: "Missing field"})

    if (!username.trim() || !email.trim()) {
     res.status(400).json({
            message: "Fields cannot be empty"
        });
        return;
    }
    
    //invalid data type check
    if(typeof username !== "string" || typeof password !== "string" || typeof email !== "string") res.json({message: "Invalid data type"})

    //check structure of email
    const [emailUsername,signDomain] = email.split("@")

    if(!emailUsername) res.json({message: "missing email username"})
    if(!signDomain) res.json({message:"missing email domain"})


    req.body.username = username.trim()
    req.body.email = email.trim().toLowerCase()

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