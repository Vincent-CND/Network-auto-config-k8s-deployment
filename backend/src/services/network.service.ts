import { db } from "../prisma/db";
import { networkCreate } from "../interfaces/interface";

export const createNetworkService = async(name: networkCreate["name"],description:networkCreate["description"],userId: networkCreate["userId"]) => {
    const dataImport = await db.orm.public.Networks.create({
        name: name,
        description: description,
        userId: userId
    })

    return dataImport
}

export const getAllNetworkService = async (userId: number) => {
    return await db.orm.public.Networks
        .where({ userId })
        .select("name", "description", "createdAt")
        .all()
}
