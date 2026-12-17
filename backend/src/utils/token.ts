import jwt, { JwtPayload } from "jsonwebtoken";
import crypto from "node:crypto"
import {env} from "../config/env"

export const genToken = (userId: number) => {
    try {
        const genAccessToken =  jwt.sign({userId},env.ACCESS_TOKEN,{expiresIn: '5m'})
        const genRefreshToken = jwt.sign({userId},env.REFRESH_TOKEN,{expiresIn: '7d'})

        const decoded = jwt.decode(genRefreshToken) as JwtPayload
        
        return {
            genAccessToken,
            genRefreshToken,
            expire_at: new Date(decoded.exp! * 1000)
        }

    } catch (error) {
        console.log("Error is ",error)
    }
}

export const hashToken = (token: string) => {
    return crypto.createHash("sha256").update(token).digest("hex")
}
