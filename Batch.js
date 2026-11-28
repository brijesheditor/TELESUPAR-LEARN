const mongoose = require("mongoose");

const BatchSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, default: "", maxlength: 2000 },
  imageUrl: { type: String, default: "" },
  category: { type: String, default: "General" },
  language: { type: String, default: "Hindi" },
  instructor: { type: String, default: "" },
  isPublished: { type: Boolean, default: true },
  sortOrder: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model("Batch", BatchSchema);
