from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import os
from typing import List, Optional
import google.generativeai as genai

# Initialize FastAPI app
app = FastAPI(title="TalentIQ AI Server", version="1.0.0")

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure Gemini API
GEMINI_API_KEY = os.getenv("GOOGLE_GEMINI_API_KEY")
if not GEMINI_API_KEY:
    raise ValueError("GOOGLE_GEMINI_API_KEY environment variable is not set")

genai.configure(api_key=GEMINI_API_KEY)
model = genai.GenerativeModel("gemini-1.5-flash")


# Request/Response Models
class CodeEvaluationRequest(BaseModel):
    language: str
    code: str
    expectedOutput: Optional[str] = None
    problemDescription: Optional[str] = None


class CodeEvaluationResponse(BaseModel):
    score: int
    correctness: int
    efficiency: int
    readability: int
    bestPractices: int
    feedback: str
    suggestions: List[str]
    highlights: List[str]
    areasForImprovement: List[str]
    potentialBugs: List[str]
    followUpQuestions: List[str]


class HintsRequest(BaseModel):
    language: str
    problemDescription: str


class HintsResponse(BaseModel):
    hints: List[str]
    approach: str
    keyDataStructures: List[str]


class NextProblemRequest(BaseModel):
    currentDifficulty: str
    successCount: int
    failureCount: int
    timeSpent: int


class NextProblemResponse(BaseModel):
    suggestedDifficulty: str
    reason: str
    topicAreas: List[str]
    recommendation: str


# Routes
@app.get("/health")
def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "service": "TalentIQ AI Server"}


@app.post("/evaluate", response_model=CodeEvaluationResponse)
async def evaluate_code(request: CodeEvaluationRequest):
    """Evaluate code quality and correctness"""
    try:
        prompt = f"""You are an expert code reviewer for technical interviews. Analyze this {request.language} code:

Code:
```{request.language}
{request.code}
```

Expected output: {request.expectedOutput or "N/A"}

Provide a detailed analysis with:
1. Score (1-10) for: correctness, efficiency, readability, best practices
2. Overall feedback: strengths and weaknesses
3. Specific suggestions for improvement
4. Potential bugs or edge cases
5. Follow-up questions to assess understanding

**IMPORTANT: Respond ONLY with valid JSON object, no other text:**
{{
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
}}"""

        response = model.generate_content(prompt)
        import json
        
        # Extract JSON from response
        response_text = response.text.strip()
        # Handle markdown code blocks
        if "```json" in response_text:
            response_text = response_text.split("```json")[1].split("```")[0]
        elif "```" in response_text:
            response_text = response_text.split("```")[1].split("```")[0]
        
        result = json.loads(response_text)
        return CodeEvaluationResponse(**result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI evaluation failed: {str(e)}")


@app.post("/hints", response_model=HintsResponse)
async def generate_hints(request: HintsRequest):
    """Generate hints for a coding problem"""
    try:
        prompt = f"""You are a helpful technical interview mentor. Generate 2-3 subtle hints to help solve this {request.language} problem, without directly revealing the solution:

Problem: {request.problemDescription}

**IMPORTANT: Respond ONLY with valid JSON object:**
{{
  "hints": ["Hint 1", "Hint 2", "Hint 3"],
  "approach": "Brief explanation of the approach",
  "keyDataStructures": ["Array", "HashMap"]
}}"""

        response = model.generate_content(prompt)
        import json
        
        response_text = response.text.strip()
        if "```json" in response_text:
            response_text = response_text.split("```json")[1].split("```")[0]
        elif "```" in response_text:
            response_text = response_text.split("```")[1].split("```")[0]
        
        result = json.loads(response_text)
        return HintsResponse(**result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Hint generation failed: {str(e)}")


@app.post("/next-problem", response_model=NextProblemResponse)
async def suggest_next_problem(request: NextProblemRequest):
    """Suggest next problem based on performance"""
    try:
        success_rate = request.successCount / max(request.successCount + request.failureCount, 1)
        
        prompt = f"""Based on the user's interview performance:
- Current Difficulty: {request.currentDifficulty}
- Success Rate: {success_rate * 100:.1f}%
- Problems Solved: {request.successCount}
- Time Spent: {request.timeSpent} minutes

Suggest the next problem difficulty level and topic areas.

**IMPORTANT: Respond ONLY with valid JSON:**
{{
  "suggestedDifficulty": "medium",
  "reason": "Ready for medium difficulty",
  "topicAreas": ["Dynamic Programming", "Trees"],
  "recommendation": "Practice more on optimization before moving to hard"
}}"""

        response = model.generate_content(prompt)
        import json
        
        response_text = response.text.strip()
        if "```json" in response_text:
            response_text = response_text.split("```json")[1].split("```")[0]
        elif "```" in response_text:
            response_text = response_text.split("```")[1].split("```")[0]
        
        result = json.loads(response_text)
        return NextProblemResponse(**result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Problem suggestion failed: {str(e)}")


if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    uvicorn.run(app, host="0.0.0.0", port=port)
