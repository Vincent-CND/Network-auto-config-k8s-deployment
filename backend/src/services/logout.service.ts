import { db } from "../prisma/db";
import { hashToken } from "../utils/tokenGenerator";

export const revokeToken = async(token: string) => {
    //take the parameter and take that to query the db

    const tokenQuery = await db.orm.public.Sessions.whereUnique({refreshToken: token}).select("id","revokedAt").first()

    if (tokenQuery === null) return "Cannot Found Token"

    if(tokenQuery){
        const revokeResult = await db.orm.public.Sessions.where({refreshToken: token}).update({revokedAt: new Date()})
        return revokeResult
    }
}