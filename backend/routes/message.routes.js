import express from "express";
import multer from "multer";
import {
  getMessages,
  sendMessage,
  getMessageFile,
  deleteMessages,
} from "../controllers/message.controller.js";
import protectRoute from "../middleware/protectRoute.js";

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
]);

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const isImage = file.mimetype.startsWith("image/") && /^image\/[a-z0-9.+-]+$/i.test(file.mimetype);
  if (isImage || ALLOWED_MIME_TYPES.has(file.mimetype)) {
    return cb(null, true);
  }
  const error = new Error("Unsupported file type");
  error.status = 400;
  return cb(error);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
    files: 1,
  },
});

const router = express.Router();

router.get("/:id", protectRoute, getMessages);
router.post("/send/:id", protectRoute, upload.single("file"), sendMessage);
router.get("/file/:messageId", protectRoute, getMessageFile);
router.delete("/delete", protectRoute, deleteMessages);

export default router;
