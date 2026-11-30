import { Request,Response,NextFunction } from "express";
import  {Jwt}  from "jsonwebtoken";


export const validateCredential = (req: Request,res: Response,next: NextFunction): void => {
    const {username,password,email} = req.body
    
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