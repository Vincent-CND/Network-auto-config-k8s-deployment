import {db} from "../prisma/db"
import bcrypt from "bcrypt"
import {genToken,hashToken} from "../utils/token"
import { login_type } from "../interfaces/interface"

export const loginService = async(username: login_type["username"],password:login_type["password"]) => {
    try {
        const credential = await db.orm.public.Users.whereUnique({username}).select("id","username","password").first()
        if (!credential) return "Incorrect"

        //check password from client with db
        const passwordCompare = await bcrypt.compare(password,credential.password)

        //if incorrect, return message 
        if(!passwordCompare) {
            const Status = "Incorrect"
            return Status
        }

        //if correct , 
        if(passwordCompare){
            //generate token
            const tokens = genToken(credential.id)
            if (!tokens) return null
            const {genAccessToken,genRefreshToken,expire_at} = tokens
            
            //task 1 save it db with hash token 

            //hash refreshtoken to save to db
            const hashRefreshToken = hashToken(genRefreshToken)

            //save db with hashed refreshtoken
            const saveToken = await db.orm.public.Sessions.create({
                userId: credential.id,
                refreshToken: hashRefreshToken,
                expireAt: expire_at
            })


            //return to client accesstoken , refreshtoken 
            
            return {
                genAccessToken,
                genRefreshToken
            }
        }

    } catch (error) {
        return null
    }
}


