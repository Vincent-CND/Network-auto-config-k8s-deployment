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
        .select("id", "name", "description", "createdAt")
        .all()
}


export const getAllNetworkByIdService = async(userId: number,id: number) : void => {
    return db.orm.public.Networks.whereUnique({userId,id}).first()
}

export const fixNetworkService = async(userId: number, id: number, updates: {name?: string, description?: string}) : void => {
    return db.orm.public.Networks.where({userId,id}).update(updates)
}

export const deleteNetworkService = async(userId: number, id: number) : void => {
    return db.orm.public.Networks.where({userId,id}).delete()
}