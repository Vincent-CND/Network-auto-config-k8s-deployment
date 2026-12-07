import {db} from "../prisma/db"
import { hashToken } from "../utils/tokenGenerator"
import jwt from "jsonwebtoken"
import {env} from "../config/env"


export const refreshAccessService = async(token:string) => {
    const queriedToken = hashToken(token)    

    const query = await db.orm.public.Sessions.whereUnique({refreshToken: queriedToken}).select("userId","revokedAt","expireAt").first()
    if(!query) return null

    const {userId,revokedAt,expireAt} = query
    const userStatus = await db.orm.public.Users.whereUnique({id: userId}).select("username","isActive").first()

    if(revokedAt !== null || expireAt <= new Date() || userStatus?.isActive !== true ) return null

    const newAccessToken = jwt.sign({userId},env.ACCESS_TOKEN,{expiresIn: '5m'})

    return newAccessToken

}