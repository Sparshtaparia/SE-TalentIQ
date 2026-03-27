import axios from "axios";
import Session from "../models/Session.js";

import { executeCodeJudge0 } from "../lib/judge0.js";

export async function executeCode(req, res) {
  try {
    const { sessionId, language, code } = req.body;

    if (!sessionId || !language || !code) {
      return res.status(400).json({ message: "sessionId, language, and code are required" });
    }

    const session = await Session.findById(sessionId).populate("host");
    if (!session) return res.status(404).json({ message: "Session not found" });

    // Only participants/host can execute code
    const userId = req.user._id.toString();
if (userId !== session.host._id.toString() && session.participant?._id?.toString() !== userId) {
      return res.status(403).json({ message: "Not authorized for this session" });
    }

    const startTime = Date.now();

    // Execute via Judge0
    const result = await executeCodeJudge0(language, code);
    const executionTime = Date.now() - startTime;
    const output = result.output || "";
    const stderr = result.error || "";
    const success = result.success;

    const snapshot = {
      timestamp: new Date(),
      language,
      code,
      output,
      success,
      executionTime,
      errors: stderr ? [stderr] : []
    };

    // Save snapshot to session
    session.codeSnapshots.push(snapshot);

    // Update metrics
    if (!session.performanceMetrics) session.performanceMetrics = {};
    const snapshots = session.codeSnapshots;
    session.performanceMetrics.avgExecTime = snapshots.reduce((sum, s) => sum + s.executionTime, 0) / snapshots.length;
    session.performanceMetrics.successRate = snapshots.filter(s => s.success).length / snapshots.length;
    session.performanceMetrics.languagesUsed = [...new Set(snapshots.map(s => s.language))];

    await session.save();

    res.json({
      success,
      output: output || "No output",
      executionTime,
      error: stderr || null,
      snapshotId: snapshot._id // for frontend reference
    });
  } catch (error) {
    console.error("Code exec error:", error);
    res.status(500).json({ message: "Execution failed", error: error.message });
  }
}

