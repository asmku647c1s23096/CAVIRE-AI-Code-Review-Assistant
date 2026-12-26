
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password_hash: {
    type: String,
    required: true
  }
}, { timestamps: { createdAt: "created_at", updatedAt: false } });

const reviewSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  project_name: { type: String, required: true },
  language: { type: String, required: true },
  file_name: String,
  code: { type: String, required: true },
  overall_score: { type: Number, required: true },
  summary: { type: String, required: true },
  metrics_json: { type: mongoose.Schema.Types.Mixed, default: {} },
  ai_review: { type: String, default: null }
}, { timestamps: { createdAt: "created_at", updatedAt: false } });

const findingSchema = new mongoose.Schema({
  review_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Review",
    required: true
  },
  severity: { type: String, required: true },
  issue: { type: String, required: true },
  explanation: { type: String, required: true },
  suggested_fix: { type: String, required: true },
  file_name: String,
  line_number: Number
});

const passwordResetSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  token_hash: { type: String, required: true, unique: true },
  expires_at: { type: Number, required: true },
  used: { type: Boolean, default: false }
}, { timestamps: { createdAt: "created_at", updatedAt: false } });

module.exports = {
  User: mongoose.model("User", userSchema),
  Review: mongoose.model("Review", reviewSchema),
  Finding: mongoose.model("Finding", findingSchema),
  PasswordReset: mongoose.model("PasswordReset", passwordResetSchema)
};
