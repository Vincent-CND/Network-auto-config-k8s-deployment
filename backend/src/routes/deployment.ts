import express from "express";
import { accessTokenValidate } from "../middlewares/authentication";
import {
    addDeployment,
    getDeployment,
    getDeployStatus,
    getResult
} from "../controllers/deployment";

const router = express.Router();

router.post("/networks/:netId/deployments", accessTokenValidate, addDeployment);
router.get("/networks/:netId/deployments", accessTokenValidate, getDeployment);
router.get("/deployments/:id", accessTokenValidate, getDeployStatus);
router.get("/deployments/:id/results", accessTokenValidate, getResult);

export default router;
