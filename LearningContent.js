const mongoose = require("mongoose");

const LearningContentSchema = new mongoose.Schema({
  chapter: { type: mongoose.Schema.Types.ObjectId, ref: "Chapter", required: true, index: true },
  type: { type: String, enum: ["video", "pdf", "link"], required: true },
  title: { type: String, required: true, trim: true, maxlength: 180 },
  url: { type: String, required: true },
  duration: { type: String, default: "" },
  description: { type: String, default: "" },
  sortOrder: { type: Number, default: 0 },
  isPublished: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model("LearningContent", LearningContentSchema);
