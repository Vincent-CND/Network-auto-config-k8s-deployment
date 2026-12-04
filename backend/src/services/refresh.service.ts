import { db } from "../prisma/db";
import { hashToken } from "../utils/tokenGenerator";
import jwt from "jsonwebtoken"
import {env} from "../config/env"

export const refTokenQuery = async(token: string) => {
    //receive from client, then hash , then compare 

    //receive and hash
    const hashClientToken = hashToken(token)
    // console.log("this is hash client token",hashClientToken)

    //query and compare
    const refTokenDbQuery = await db.orm.public.Sessions.whereUnique({refreshToken: hashClientToken}).first()

    if(!refTokenDbQuery) return "Invalid refresh token"

    if(refTokenDbQuery?.expireAt <= new Date()) return "token expired"

    if(refTokenDbQuery?.revokedAt !== null) return "Session revoked"

    const userStatus = await db.orm.public.Users.select("id","username","isActive").whereUnique({id: refTokenDbQuery.userId}).first()

    if(!userStatus?.isActive) return "User's inactive"
    
    const newAccessToken = jwt.sign({userId: refTokenDbQuery.userId},env.ACCESS_TOKEN,{expiresIn: '15m'})

    return newAccessToken
}