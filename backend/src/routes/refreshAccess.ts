import express from "express"
import {refreshAccess} from "../controllers/refreshAccess"
import {refreshTokenValidate } from "../middlewares/authentication"

const router = express.Router()


router.post("/refreshAccess",refreshTokenValidate,refreshAccess)

export default router
