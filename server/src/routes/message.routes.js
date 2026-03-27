import { Router } from "express";
import { protect } from "../middleware/auth.js";
import { sendMessage, getMessages, deleteMessage } from "../controllers/message.controller.js";

const router = Router();
router.post("/:channelId", protect, sendMessage);
router.get("/:channelId", protect, getMessages);
router.delete("/:messageId", protect, deleteMessage);
export default router;
