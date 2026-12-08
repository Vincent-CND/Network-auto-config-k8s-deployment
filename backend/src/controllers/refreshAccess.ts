import { Request, Response, NextFunction } from "express";
import { refreshAccessService } from "../services/refreshAccess.service";

export const refreshAccess = async (req: Request,res: Response,next: NextFunction): Promise<void> => {

    try {
        const { token } = req.body;

        const newAccessToken = await refreshAccessService(token);

        if (!newAccessToken) {
            res.status(401).json({
                message: "Please log in again"
            });
            return;
        }

        res.status(200).json({ newAccessToken });

    } catch (error) {
        next(error);
    }
};