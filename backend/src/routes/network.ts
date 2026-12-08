import express from 'express'
import { accessTokenValidate } from "../middlewares/authentication"
import {createNetwork,getAllNetwork} from "../controllers/network"

const router = express.Router()


router.post("/networks",accessTokenValidate,createNetwork)
router.get("/networks",accessTokenValidate,getAllNetwork)


export default router