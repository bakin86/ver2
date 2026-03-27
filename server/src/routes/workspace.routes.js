import { Router } from "express";
import { protect } from "../middleware/auth.js";
import { createWorkspace, getMyWorkspaces, joinWorkspace } from "../controllers/workspace.controller.js";

const router = Router();
router.post("/", protect, createWorkspace);
router.get("/", protect, getMyWorkspaces);
router.post("/join", protect, joinWorkspace);
export default router;
