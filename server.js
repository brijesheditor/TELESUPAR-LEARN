require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const Batch = require("./models/Batch");
const Subject = require("./models/Subject");
const Chapter = require("./models/Chapter");
const LearningContent = require("./models/LearningContent");

const app = express();
app.disable("x-powered-by");
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(express.json({ limit: "1mb" }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false }));

const allowedOrigins = (process.env.FRONTEND_ORIGIN || "")
  .split(",").map(x => x.trim()).filter(Boolean);
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("Origin not allowed by CORS"));
  }
}));

const asyncHandler = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const validId = id => mongoose.Types.ObjectId.isValid(id);
const adminOnly = (req, res, next) => {
  const expected = process.env.ADMIN_API_KEY;
  const supplied = req.get("x-admin-key");
  if (!expected || expected.length < 24) {
    return res.status(503).json({ success: false, message: "Admin API is not configured. Set a long ADMIN_API_KEY." });
  }
  if (!supplied || supplied !== expected) return res.status(401).json({ success: false, message: "Unauthorized" });
  next();
};
const cleanText = (v, max = 180) => typeof v === "string" ? v.trim().slice(0, max) : "";

app.get("/api/health", (req, res) => res.json({
  success: true,
  app: "TELESUPAR LEARN API",
  database: mongoose.connection.readyState === 1 ? "connected" : "disconnected"
}));

// Public catalog
app.get("/api/batches", asyncHandler(async (req, res) => {
  const q = cleanText(req.query.q, 80);
  const filter = { isPublished: true };
  if (q) filter.$or = [{ title: { $regex: q, $options: "i" } }, { category: { $regex: q, $options: "i" } }];
  const items = await Batch.find(filter).sort({ sortOrder: 1, createdAt: -1 }).lean();
  res.json({ success: true, count: items.length, data: items });
}));

app.get("/api/batches/:id", asyncHandler(async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid batch ID" });
  const item = await Batch.findOne({ _id: req.params.id, isPublished: true }).lean();
  if (!item) return res.status(404).json({ success: false, message: "Batch not found" });
  res.json({ success: true, data: item });
}));

app.get("/api/batches/:id/subjects", asyncHandler(async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid batch ID" });
  const batch = await Batch.findOne({ _id: req.params.id, isPublished: true }).select("_id").lean();
  if (!batch) return res.status(404).json({ success: false, message: "Batch not found" });
  const data = await Subject.find({ batch: batch._id, isPublished: true }).sort({ sortOrder: 1, createdAt: 1 }).lean();
  res.json({ success: true, count: data.length, data });
}));

app.get("/api/subjects/:id/chapters", asyncHandler(async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid subject ID" });
  const subject = await Subject.findOne({ _id: req.params.id, isPublished: true }).select("_id").lean();
  if (!subject) return res.status(404).json({ success: false, message: "Subject not found" });
  const data = await Chapter.find({ subject: subject._id, isPublished: true }).sort({ sortOrder: 1, createdAt: 1 }).lean();
  res.json({ success: true, count: data.length, data });
}));

app.get("/api/chapters/:id/content", asyncHandler(async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid chapter ID" });
  const chapter = await Chapter.findOne({ _id: req.params.id, isPublished: true }).select("_id").lean();
  if (!chapter) return res.status(404).json({ success: false, message: "Chapter not found" });
  const data = await LearningContent.find({ chapter: chapter._id, isPublished: true }).sort({ sortOrder: 1, createdAt: 1 }).lean();
  res.json({ success: true, count: data.length, data });
}));

// Admin CRUD: send x-admin-key header. Only add content you own or are authorized to distribute.
app.post("/api/admin/batches", adminOnly, asyncHandler(async (req, res) => {
  const title = cleanText(req.body.title);
  if (!title) return res.status(400).json({ success: false, message: "Batch title is required" });
  const data = await Batch.create({
    title, description: cleanText(req.body.description, 2000),
    imageUrl: cleanText(req.body.imageUrl, 1000), category: cleanText(req.body.category, 80) || "General",
    language: cleanText(req.body.language, 40) || "Hindi", instructor: cleanText(req.body.instructor, 120),
    isPublished: req.body.isPublished !== false, sortOrder: Number(req.body.sortOrder) || 0
  });
  res.status(201).json({ success: true, data });
}));

app.post("/api/admin/subjects", adminOnly, asyncHandler(async (req, res) => {
  if (!validId(req.body.batchId) || !cleanText(req.body.title)) return res.status(400).json({ success: false, message: "Valid batchId and title are required" });
  const batch = await Batch.findById(req.body.batchId);
  if (!batch) return res.status(404).json({ success: false, message: "Batch not found" });
  const data = await Subject.create({ batch: batch._id, title: cleanText(req.body.title), description: cleanText(req.body.description, 1000), sortOrder: Number(req.body.sortOrder) || 0, isPublished: req.body.isPublished !== false });
  res.status(201).json({ success: true, data });
}));

app.post("/api/admin/chapters", adminOnly, asyncHandler(async (req, res) => {
  if (!validId(req.body.subjectId) || !cleanText(req.body.title)) return res.status(400).json({ success: false, message: "Valid subjectId and title are required" });
  const subject = await Subject.findById(req.body.subjectId);
  if (!subject) return res.status(404).json({ success: false, message: "Subject not found" });
  const data = await Chapter.create({ subject: subject._id, title: cleanText(req.body.title), description: cleanText(req.body.description, 1000), sortOrder: Number(req.body.sortOrder) || 0, isPublished: req.body.isPublished !== false });
  res.status(201).json({ success: true, data });
}));

app.post("/api/admin/content", adminOnly, asyncHandler(async (req, res) => {
  const { chapterId, type, url } = req.body;
  const title = cleanText(req.body.title);
  if (!validId(chapterId) || !["video", "pdf", "link"].includes(type) || !title || typeof url !== "string" || !/^https:\/\//i.test(url)) {
    return res.status(400).json({ success: false, message: "Valid chapterId, title, type and HTTPS url are required" });
  }
  const chapter = await Chapter.findById(chapterId);
  if (!chapter) return res.status(404).json({ success: false, message: "Chapter not found" });
  const data = await LearningContent.create({ chapter: chapter._id, type, title, url, duration: cleanText(req.body.duration, 30), description: cleanText(req.body.description, 1000), sortOrder: Number(req.body.sortOrder) || 0, isPublished: req.body.isPublished !== false });
  res.status(201).json({ success: true, data });
}));

app.use((req, res) => res.status(404).json({ success: false, message: "API route not found" }));
app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(500).json({ success: false, message: "Server error" });
});

const PORT = process.env.PORT || 5000;
mongoose.connect(process.env.MONGODB_URI)
  .then(() => app.listen(PORT, () => console.log(`TELESUPAR LEARN API running on ${PORT}`)))
  .catch(err => { console.error("MongoDB connection failed:", err.message); process.exit(1); });
