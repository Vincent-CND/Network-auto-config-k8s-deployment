import {db} from "../prisma/db"
import bcrypt from "bcrypt"
import {regis_type} from "../interfaces/interface"

export const registerService = async (username:regis_type["username"], password:regis_type["password"],email:regis_type["email"]) => {
    // const addUserDb = await db.orm.public.Users.create({})

    //hashing password
    const saltRounds = 10
    const hashPassword = await bcrypt.hash(password,saltRounds)

    //add username and password to db
    try {
        const addCredentialtoDatabase: credential = await db.orm.public.Users.create({
            username: username,
            password: hashPassword,
            email: email
        })
        
        if(!addCredentialtoDatabase) return null
    } catch (error) {
        console.log(error)
    }
}