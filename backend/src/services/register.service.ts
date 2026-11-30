import {db} from "../prisma/db"
import bcrypt from "bcrypt"

export const registerService = async (username:string, password:string,email:string) => {
    // const addUserDb = await db.orm.public.Users.create({})

    //hashing password
    const saltRounds = 10
    const hashPassword = await bcrypt.hash(password,saltRounds)

    //add username and password to db
    try {
        const addCredentialtoDatabase = await db.orm.public.Users.create({
            username: username,
            password: hashPassword,
            email: email
        })
        
        if(!addCredentialtoDatabase) return null
    } catch (error) {
        console.log(error)
    }
}