import mongoose from "mongoose";

const analyticsMetricSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Session"
    },
    metricType: {
      type: String,
      enum: ['session_completed', 'code_executed', 'problem_solved', 'feedback_received', 'rating_given'],
      required: true
    },
    value: Number,
    metadata: {
      language: String,
      difficulty: String,
      problemId: String,
      executionTime: Number,
      codeLength: Number
    },
    performanceData: {
      avgExecutionTime: Number,
      successCount: Number,
      attemptCount: Number,
      timeSpent: Number
    }
  },
  { timestamps: true }
);

// Index for efficient querying
analyticsMetricSchema.index({ userId: 1, createdAt: -1 });
analyticsMetricSchema.index({ metricType: 1, createdAt: -1 });

const AnalyticsMetric = mongoose.model("AnalyticsMetric", analyticsMetricSchema);

export default AnalyticsMetric;
