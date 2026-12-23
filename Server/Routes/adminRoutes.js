import express from "express";
import { adminLogin, getAllBlogsAdmin, getAllCommentsAdmin, getDashboard, deleteCommentById, approveComment } from "../Controllers/adminController.js";
import auth from "../Middleware/auth.js";
import { requireRole } from "../Middleware/role.js";
import { loginLimit } from "../Middleware/rateLimits.js";

const router = express.Router();

router.post("/login", loginLimit, adminLogin);

// Everything below this line is for the admin only.
router.use(auth, requireRole("admin"));
router.get("/blogs", getAllBlogsAdmin);
router.get("/comments", getAllCommentsAdmin);
router.get("/dashboard", getDashboard);
router.post("/delete-comment", deleteCommentById);
router.post("/approve-comment", approveComment);

export default router;
