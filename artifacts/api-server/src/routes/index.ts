import { Router, type IRouter } from "express";
import { requireAuth } from "../middlewares/authMiddleware";
import healthRouter from "./health";
import authRouter from "./auth";
import healthChatRouter from "./health-chat";
import healthInsightsRouter from "./health-insights";
import visionAnalysisRouter from "./vision-analysis";
import medicalCopilotRouter from "./medical-copilot";

const router: IRouter = Router();

// Public endpoints
router.use(healthRouter);
router.use(authRouter);

// All routes registered below require a valid Supabase access token.
router.use(requireAuth);
router.use(healthChatRouter);
router.use(healthInsightsRouter);
router.use(visionAnalysisRouter);
router.use(medicalCopilotRouter);

export default router;