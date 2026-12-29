import type { Request, Response } from "express";
import {
    deploymentParamsSchema,
    deploymentCreateSchema,
    deploymentRouteIdSchema,
    deploymentHistorySchema
} from "../validations/schema";
import {
    postDeployService,
    getNetworkDeploymentsService,
    getDeploymentStatusService,
    getDeploymentResultsService
} from "../services/deployment.service";

export const addDeployment = async (req: Request, res: Response): Promise<void> => {
    const params = deploymentParamsSchema.safeParse({ networkId: req.params.netId });
    const body = deploymentCreateSchema.safeParse(req.body);
    if (!params.success || !body.success) {
        res.status(400).json({ errors: params.error?.issues ?? body.error?.issues });
        return;
    }

    try {
        const result = await postDeployService(params.data.networkId, res.locals.userId, body.data);
        if (result.kind === "NOT_FOUND") {
            res.status(404).json({ message: "Network or configurations not found" });
            return;
        }
        if (result.kind === "INVALID") {
            res.status(422).json(result.validation);
            return;
        }
        res.status(201).json({ deployments: result.deployments });
    } catch {
        res.status(500).json({ message: "Could not process deployment" });
    }
};

// accessTokenValidate đã lưu ID của người đăng nhập vào res.locals.userId.
// Controller kiểm tra ID trên URL, gọi service và chuyển kết quả thành HTTP response.
export async function getDeployment(req: Request, res: Response): Promise<void> {
    const networkId = deploymentRouteIdSchema.safeParse(req.params.netId);
    if (!networkId.success) {
        res.status(400).json({ message: "Invalid network ID" });
        return;
    }

    const filters = deploymentHistorySchema.safeParse(req.query);
    if (!filters.success) {
        res.status(400).json({ errors: filters.error.issues });
        return;
    }

    try {
        const history = await getNetworkDeploymentsService(networkId.data, res.locals.userId, filters.data);
        // Chỉ trả 404 khi không tìm thấy network của user. Lịch sử trống vẫn trả 200.
        if (history === null) {
            res.status(404).json({ message: "Network not found" });
            return;
        }

        res.status(200).json(history);
    } catch {
        res.status(500).json({ message: "Could not load deployments" });
    }
}

export async function getDeployStatus(req: Request, res: Response): Promise<void> {
    const deploymentId = deploymentRouteIdSchema.safeParse(req.params.id);
    if (!deploymentId.success) {
        res.status(400).json({ message: "Invalid deployment ID" });
        return;
    }

    try {
        const deployment = await getDeploymentStatusService(deploymentId.data, res.locals.userId);
        if (!deployment) {
            res.status(404).json({ message: "Deployment not found" });
            return;
        }

        res.status(200).json({ deployment });
    } catch {
        res.status(500).json({ message: "Could not load deployment status" });
    }
}

export async function getResult(req: Request, res: Response): Promise<void> {
    const deploymentId = deploymentRouteIdSchema.safeParse(req.params.id);
    if (!deploymentId.success) {
        res.status(400).json({ message: "Invalid deployment ID" });
        return;
    }

    try {
        const results = await getDeploymentResultsService(deploymentId.data, res.locals.userId);
        if (results === null) {
            res.status(404).json({ message: "Deployment not found" });
            return;
        }

        res.status(200).json({ results });
    } catch {
        res.status(500).json({ message: "Could not load deployment results" });
    }
}
