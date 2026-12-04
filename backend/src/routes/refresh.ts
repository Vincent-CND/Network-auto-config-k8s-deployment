import express from "express"
import {refreshTokenValidate} from "../controllers/refresh"

const router = express.Router()

router.post("/refresh",refreshTokenValidate)    

export default router