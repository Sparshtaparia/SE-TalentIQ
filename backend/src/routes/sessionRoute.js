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
import { evaluateCode, generateHints, suggestNextProblem } from "../controllers/aiController.js";
import { executeCode } from "../controllers/codeController.js";

const router = express.Router();

// Session CRUD routes
router.post("/", protectRoute, createSession);
router.get("/active", protectRoute, getActiveSessions);
router.get("/my-recent", protectRoute, getMyRecentSessions);
router.get("/:id", protectRoute, getSessionById);
router.post("/:id/join", protectRoute, joinSession);
router.post("/:id/end", protectRoute, endSession);

// Code execution
router.post("/:id/execute", protectRoute, executeCode);

// AI evaluation and feedback
router.post("/:id/evaluate", protectRoute, evaluateCode);
router.post("/:id/hints", protectRoute, generateHints);
router.post("/:id/next-problem", protectRoute, suggestNextProblem);

export default router;

