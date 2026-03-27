import express from "express";
import { protectRoute } from "../middleware/protectRoute.js";
import { 
  createSession, 
  getActiveSessions, 
  getMyRecentSessions, 
  getSessionById, 
  joinSession, 
  endSession 
} from "../controllers/sessionController.js";
import { evaluateCode } from "../controllers/aiController.js";
import { executeCode } from "../controllers/codeController.js";

const router = express.Router();

// Session routes
router.post("/", protectRoute, createSession);
router.get("/active", protectRoute, getActiveSessions);
router.get("/my-recent", protectRoute, getMyRecentSessions);
router.get("/:id", protectRoute, getSessionById);
router.post("/:id/join", protectRoute, joinSession);
router.post("/:id/end", protectRoute, endSession);

// AI evaluation


router.post("/:id/execute", protectRoute, executeCode);
export default router;

