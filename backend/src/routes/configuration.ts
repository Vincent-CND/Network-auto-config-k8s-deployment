import express from "express"
import { accessTokenValidate } from "../middlewares/authentication"
import {postConfiguration,getConfiguration,deleteConfiguration,validateConfiguration} from "../controllers/configuration"

const router = express.Router()

router.post("/networks/:netId/configurations",accessTokenValidate,postConfiguration)
router.get("/networks/:netId/configurations",accessTokenValidate,getConfiguration)
router.delete("/configurations/:configurationId",accessTokenValidate,deleteConfiguration)
router.post("/networks/:networkId/configurations/validate",accessTokenValidate,validateConfiguration);
export default router