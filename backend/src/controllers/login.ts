import { Response,Request } from "express";
import {user} from "../interfaces/user"
import { loginService } from "../services/login.service";

export const login = async (req: Request, res:Response): Promise<void> => {
    const {username,password,email} : user = req.body
    
    const result = loginService(username,password,email)

}



