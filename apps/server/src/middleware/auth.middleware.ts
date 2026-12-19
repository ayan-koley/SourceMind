import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../utils/auth.js";
import { NextFunction, Request, Response } from 'express';
import type { User } from 'better-auth'


declare global {
    namespace Express {
        interface Request {
            user?: User
        }
    }
}



export const validateUser = async(req: Request, res: Response, next: NextFunction) => {
    try {
        const session = await auth.api.getSession({
            headers: fromNodeHeaders(req.headers)
        })
        if (!session || !session.user) {
            return res.status(401).json({ error: "Unauthorized" });
        }
        req.user = session.user;
        next();
    } catch (error) {
        console.error("Error validating user:", error);
        res.status(500).json({ error: "Internal Server Error on validateUser" });
    }
}