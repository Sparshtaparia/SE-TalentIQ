import mongoose from "mongoose";

const feedbackSchema = new mongoose.Schema(
  {
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Session",
      required: true
    },
    evaluatedByUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    evaluatedForUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    score: {
      type: Number,
      min: 1,
      max: 10
    },
    feedback: String,
    suggestions: [String],
    codeQuality: {
      correctness: Number,
      efficiency: Number,
      readability: Number,
      bestPractices: Number
    },
    highlights: [String],
    areasForImprovement: [String],
    followUpQuestions: [String],
    type: {
      type: String,
      enum: ['ai', 'interviewer'],
      default: 'ai'
    }
  },
  { timestamps: true }
);

const Feedback = mongoose.model("Feedback", feedbackSchema);

export default Feedback;
