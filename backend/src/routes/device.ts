import express from "express"
import {addDevice,getDevice,updateDevice,deleteDevice} from "../controllers/device"
import { accessTokenValidate } from "../middlewares/authentication"

const router = express.Router()


router.post("/networks/:id/devices",accessTokenValidate,addDevice)
router.get("/networks/:id/devices",accessTokenValidate,getDevice)
router.patch("/devices/:deviceId",accessTokenValidate,updateDevice)
router.delete("/devices/:deviceId",accessTokenValidate,deleteDevice)

export default router
