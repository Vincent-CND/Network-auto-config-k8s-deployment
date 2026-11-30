import express from "express"
import {validateCredential} from "../middlewares/authentication"
import {register} from "../controllers/register"

const router = express.Router()

router.post("/register",validateCredential,register)


export default router