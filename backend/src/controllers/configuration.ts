import { Response,Request,NextFunction } from "express";
import {configurationCreateSchema,configurationValidationSchema} from "../validations/schema";
import {postConfigurationService,getConfigurationService,deleteConfigurationService,validateConfigurationService} from "../services/configuration.service"

export const postConfiguration = async(req: Request,res: Response): Promise<void> => {
    const networkId = Number(req.params.netId);
    const userId = res.locals.userId;

    if (!Number.isSafeInteger(networkId) || networkId <= 0) {
        res.status(400).json({ message: "Invalid network ID" });
        return;
    }

    const result = configurationCreateSchema.safeParse(req.body);

    if (!result.success) {
        res.status(400).json({
            message: "Invalid configuration",
            errors: result.error.issues
        });
        return;
    }

    //call the service
    const postConfigCall = await postConfigurationService(networkId,userId,result.data)

    res.json({postConfigCall})
}



export const getConfiguration = async (req: Request,res: Response,next: NextFunction): Promise<void> => {

    const networkId = Number(req.params.netId);
    const userId = res.locals.userId;

    if (!Number.isSafeInteger(networkId) || networkId <= 0) {
        res.status(400).json({
            message: "Invalid network ID"
        });
        return;
    }

    try {
        const configurations = await getConfigurationService(
            networkId,
            userId
        );

        if (configurations === null) {
            res.status(404).json({
                message: "Network not found"
            });
            return;
        }

        res.status(200).json({ configurations });

    } catch (error) {
        next(error);
    }
};


export const deleteConfiguration = async (req: Request,res: Response,next: NextFunction): Promise<void> => {

    const configurationId = Number(req.params.configurationId);
    const userId = res.locals.userId;

    if (!Number.isSafeInteger(configurationId) || configurationId <= 0) {
        res.status(400).json({
            message: "Invalid configuration ID"
        });
        return;
    }

    try {
        const result = await deleteConfigurationService(
            configurationId,
            userId
        );

        if (result === "NOT_FOUND") {
            res.status(404).json({
                message: "Configuration not found"
            });
            return;
        }

        if (result === "HAS_DEPLOYMENTS") {
            res.status(409).json({
                message: "Cannot delete configuration with existing deployments"
            });
            return;
        }

        res.status(200).json({
            message: "Configuration deleted successfully"
        });

    } catch (error) {
        next(error);
    }
};


export const validateConfiguration = async (req: Request,res: Response,next: NextFunction): Promise<void> => {

    const networkId = Number(req.params.networkId);
    const userId = res.locals.userId;

    if (!Number.isSafeInteger(networkId) || networkId <= 0) {
        res.status(400).json({
            message: "Invalid network ID"
        });
        return;
    }

    const result = configurationValidationSchema.safeParse(req.body);

    if (!result.success) {
        res.status(400).json({
            message: "Invalid input"
        });
        return;
    }

    try {
        const validation = await validateConfigurationService(
            networkId,
            userId,
            result.data
        );

        if (!validation) {
            res.status(404).json({
                message: "Network or configurations not found"
            });
            return;
        }

        res.status(200).json(validation);

    } catch (error) {
        next(error);
    }
};