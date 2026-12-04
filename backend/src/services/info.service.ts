import { role } from "@prisma/orm-postgres/contract-builder"
import {db} from "../prisma/db"

export const fetchUserInfo = async (userId: number) => {
    const userDataDB = await db.orm.public.Users.select("username","email","role").whereUnique({id: userId}).first()

    if(!userDataDB) return "User not found"

    if(userDataDB) {
        const name = userDataDB.username
        const email = userDataDB.email
        const role = userDataDB.role


        return {
            name,
            email,
            role
        }
    }


}