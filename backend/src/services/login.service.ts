import {db} from "../prisma/db"
import bcrypt from "bcrypt"

export const loginService = async(username: string,password:string,email:string) => {
    const credential = await db.orm.public.Users.select("username","password").all()
}


