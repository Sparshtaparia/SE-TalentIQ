import genAI from "../lib/gemini.js";
import Session from "../models/Session.js";
import Feedback from "../models/Feedback.js";
import AnalyticsMetric from "../models/AnalyticsMetric.js";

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

    const prompt = `You are an expert code reviewer for technical interviews. Analyze this ${language} code:

Code:
\`\`\`${language}
${code}
\`\`\`

Expected output: ${expectedOutput || "N/A"}

Provide a detailed analysis with:
1. Score (1-10) for: correctness, efficiency, readability, best practices
2. Overall feedback: strengths and weaknesses
3. Specific suggestions for improvement
4. Potential bugs or edge cases
5. Follow-up questions to assess understanding

**IMPORTANT: Respond ONLY with valid JSON object, no other text:**
{
  "score": 8,
  "correctness": 9,
  "efficiency": 7,
  "readability": 8,
  "bestPractices": 7,
  "feedback": "Good structure and logic...",
  "suggestions": ["Add error handling", "Consider edge cases"],
  "highlights": ["Clean code", "Good variable names"],
  "areasForImprovement": ["Error handling"],
  "potentialBugs": ["Doesn't handle null input"],
  "followUpQuestions": ["How would you optimize this for large inputs?"]
}`;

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

    // Save to Feedback model
    const feedback = new Feedback({
      sessionId: session._id,
      evaluatedByUserId: req.user._id,
      evaluatedForUserId: session.participant || session.host,
      score: aiResult.score,
      feedback: aiResult.feedback,
      suggestions: aiResult.suggestions || [],
      codeQuality: {
        correctness: aiResult.correctness,
        efficiency: aiResult.efficiency,
        readability: aiResult.readability,
        bestPractices: aiResult.bestPractices
      },
      highlights: aiResult.highlights || [],
      areasForImprovement: aiResult.areasForImprovement || [],
      followUpQuestions: aiResult.followUpQuestions || [],
      type: 'ai'
    });

    await feedback.save();

    // Also add to session for backward compatibility
    const sessionFeedback = {
      timestamp: new Date(),
      score: aiResult.score,
      feedback: aiResult.feedback,
      suggestions: aiResult.suggestions || []
    };
    session.aiFeedbacks.push(sessionFeedback);
    await session.save();

    // Log analytics
    await AnalyticsMetric.create({
      userId: req.user._id,
      sessionId: session._id,
      metricType: 'feedback_received',
      value: aiResult.score,
      metadata: {
        language,
        difficulty: session.difficulty,
        codeLength: code.length
      }
    });

    res.json({
      ...aiResult,
      feedbackId: feedback._id
    });
  } catch (error) {
    console.error("AI eval error:", error);
    res.status(500).json({ message: "AI evaluation failed", error: error.message });
  }
}

export async function generateHints(req, res) {
  try {
    const { sessionId, language, problemDescription } = req.body;

    const session = await Session.findById(sessionId).populate("host");
    if (!session) return res.status(404).json({ message: "Session not found" });

    const prompt = `You are a helpful technical interview mentor. Generate 2-3 subtle hints to help solve this ${language} problem, without directly revealing the solution:

Problem: ${problemDescription}

**IMPORTANT: Respond ONLY with valid JSON object:**
{
  "hints": ["Hint 1", "Hint 2", "Hint 3"],
  "approach": "Brief explanation of the approach",
  "keyDataStructures": ["Array", "HashMap"]
}`;

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const result = await model.generateContent(prompt);
    const text = result.response.text();

    let hints;
    try {
      hints = JSON.parse(text.trim());
    } catch (parseError) {
      throw new Error(`Invalid JSON response`);
    }

    res.json(hints);
  } catch (error) {
    console.error("Hints generation error:", error);
    res.status(500).json({ message: "Failed to generate hints", error: error.message });
  }
}

export async function suggestNextProblem(req, res) {
  try {
    const { userId, sessionId } = req.body;

    const session = await Session.findById(sessionId);
    if (!session) return res.status(404).json({ message: "Session not found" });

    const prompt = `Based on the interview session where the problem was "${session.problem}" with difficulty "${session.difficulty}", suggest the next problem difficulty level and type.

Current performance: The candidate completed this problem.

**IMPORTANT: Respond ONLY with valid JSON:**
{
  "suggestedDifficulty": "medium",
  "reason": "Ready for medium difficulty",
  "topicAreas": ["Dynamic Programming", "Trees"],
  "recommendation": "Practice more on optimization before moving to hard"
}`;

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const result = await model.generateContent(prompt);
    const text = result.response.text();

    let suggestion;
    try {
      suggestion = JSON.parse(text.trim());
    } catch (parseError) {
      throw new Error(`Invalid JSON response`);
    }

    res.json(suggestion);
  } catch (error) {
    console.error("Problem suggestion error:", error);
    res.status(500).json({ message: "Failed to suggest problem", error: error.message });
  }
}

