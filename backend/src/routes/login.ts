import express from "express"
import {login} from "../controllers/login"
import {validateCredential} from "../middlewares/authentication"

const router = express.Router()

router.post("/login",validateCredential,login)

export default router
