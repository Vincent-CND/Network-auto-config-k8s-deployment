import { Request,Response } from "express";
import {user} from "../interfaces/interface"
import {registerService} from "../services/register.service"

export const register = async (req:Request,res: Response) : Promise<void> => {
    const {username,password,email}: user = req.body

    const registerResult = registerService(username,password,email)

    if(registerResult === null) {
        res.json({message: "cannot register this account"})
    } else{
        res.json({message: "Created Successfully"})
    }

}