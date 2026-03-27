import express from "express";
import { protectRoute } from "../middleware/protectRoute.js";
import {
  getUserStats,
  getLeaderboard,
  getSessionReplay,
  logEvent
} from "../controllers/analyticsController.js";

const router = express.Router();

// User statistics
router.get("/user-stats/:userId", protectRoute, getUserStats);

// Leaderboard
router.get("/leaderboard", protectRoute, getLeaderboard);

// Session replay
router.get("/session-replay/:sessionId", protectRoute, getSessionReplay);

// Log events
router.post("/log-event", protectRoute, logEvent);

export default router;
