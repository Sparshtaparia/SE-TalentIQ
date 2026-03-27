import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      default: '',
    },
    profileImage: {
      type: String,
      default: "",
    },
    clerkId: {
      type: String,
      required: true,
      unique: true,
    },
    stats: {
      sessionsHosted: { type: Number, default: 0 },
      sessionsParticipated: { type: Number, default: 0 },
      problemsSolved: { type: Number, default: 0 },
      averageRating: { type: Number, default: 0 },
      totalScore: { type: Number, default: 0 }
    },
    preferences: {
      preferredLanguages: { type: [String], default: ['javascript'] },
      preferredDifficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
      notifications: { type: Boolean, default: true }
    }
  },
  { timestamps: true } // createdAt, updatedAt
);

const User = mongoose.model("User", userSchema);

export default User;
