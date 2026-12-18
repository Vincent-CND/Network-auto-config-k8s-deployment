import express from "express"
import { accessTokenValidate } from "../middlewares/authentication"
import {postConnection,getConnection} from "../controllers/connection"

const router = express.Router()

router.post("/networks/:netId/connections",accessTokenValidate,postConnection)
router.get("/networks/:netId/connections",accessTokenValidate,getConnection)
export default router