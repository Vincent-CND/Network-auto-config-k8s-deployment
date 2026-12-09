import express from 'express'
import { accessTokenValidate } from "../middlewares/authentication"
import {createNetwork,getAllNetwork,getAllNetworkById,fixNetwork,deleteNetwork} from "../controllers/network"

const router = express.Router()


router.post("/networks",accessTokenValidate,createNetwork)
router.get("/networks",accessTokenValidate,getAllNetwork)
router.get("/networks/:id",accessTokenValidate,getAllNetworkById)
router.patch("/networks/:id",accessTokenValidate,fixNetwork)
router.delete("/networks/:id",accessTokenValidate,deleteNetwork)
export default router