import express from "express"
import { accessTokenValidate } from "../middlewares/authentication"
import {postConnection,getConnection,deleteConnection} from "../controllers/connection"

const router = express.Router()

router.post("/networks/:netId/connections",accessTokenValidate,postConnection)
router.get("/networks/:netId/connections",accessTokenValidate,getConnection)
// router.patch("/connections/:Id",accessTokenValidate,patchConnection)
router.delete("/connections/:Id",accessTokenValidate,deleteConnection)

export default router