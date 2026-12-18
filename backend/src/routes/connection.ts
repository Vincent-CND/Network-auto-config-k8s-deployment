import express from "express"
import { accessTokenValidate } from "../middlewares/authentication"
import {postConnection} from "../controllers/connection"

const router = express.Router()

router.post("/networks/:netId/connections",accessTokenValidate,postConnection)

export default router