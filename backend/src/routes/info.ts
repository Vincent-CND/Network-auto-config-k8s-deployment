import express from "express"
import {info} from "../controllers/info"
import {accessTokenValidate} from "../middlewares/authentication"

const router = express.Router()

router.get("/info",accessTokenValidate,info)

export default router