import mongoose from "mongoose";

const executionResultSchema = new mongoose.Schema(
  {
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Session",
      required: true
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    language: {
      type: String,
      required: true,
      enum: ['javascript', 'python', 'java']
    },
    code: {
      type: String,
      required: true
    },
    output: String,
    error: String,
    success: Boolean,
    executionTime: Number,
    memory: Number,
    statusId: Number,
    stdin: { type: String, default: "" },
    expectedOutput: String
  },
  { timestamps: true }
);

const ExecutionResult = mongoose.model("ExecutionResult", executionResultSchema);

export default ExecutionResult;
