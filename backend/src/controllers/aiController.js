import genAI from "../lib/gemini.js";
import Session from "../models/Session.js";

// Gemini client from lib

export async function evaluateCode(req, res) {
  try {
    const { sessionId, language, code, expectedOutput } = req.body;

    const session = await Session.findById(sessionId).populate("host");
    if (!session) return res.status(404).json({ message: "Session not found" });

    // Only host can evaluate
    if (req.user._id.toString() !== session.host._id.toString()) {
      return res.status(403).json({ message: "Only host can evaluate code" });
    }

    const prompt = `Analyze this ${language} code for an interview problem:
Code:
\`\`\`${language}
${code}
\`\`\`

Expected output: ${expectedOutput || "N/A"}

Provide:
1. Score (1-10): correctness, efficiency, readability
2. Feedback: strengths/weaknesses
3. Suggestions: improvements/best practices
4. Potential bugs/edge cases

**IMPORTANT: Respond ONLY with valid JSON object, no other text:**
{"score": 8, "feedback": "Good structure...", "suggestions": ["Use const", "Add error handling"]}`;

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const result = await model.generateContent(prompt);
    const text = result.response.text();

    // Parse JSON from response (prompt enforces JSON)
    let aiResult;
    try {
      aiResult = JSON.parse(text.trim());
    } catch (parseError) {
      throw new Error(`Invalid JSON response: ${text.slice(0, 200)}...`);
    }

    // Save to session
    const feedback = {
      timestamp: new Date(),
      score: aiResult.score,
      feedback: aiResult.feedback,
      suggestions: aiResult.suggestions || []
    };
    session.aiFeedbacks.push(feedback);
    await session.save();

    res.json({
      ...aiResult,
      feedbackId: feedback._id
    });
  } catch (error) {
    console.error("AI eval error:", error);
    res.status(500).json({ message: "AI evaluation failed", error: error.message });
  }
}

