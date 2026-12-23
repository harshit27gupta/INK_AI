import express from "express";
import upload from "../Middleware/multer.js";
import { addBlog, getBlogs, getBlogById, deleteBlogById, togglePublish, addComment, getBlogComments, generateContent } from "../Controllers/blogController.js";
import auth, { optionalAuth } from "../Middleware/auth.js";
import { requireRole } from "../Middleware/role.js";
import { aiWriteLimit, commentLimit } from "../Middleware/rateLimits.js";

const blogRouter = express.Router();

blogRouter.post("/add", auth, requireRole("admin"), upload.single("image"), addBlog);
blogRouter.get("/all", getBlogs);
blogRouter.get("/:blog_id", optionalAuth, getBlogById);
blogRouter.post("/delete", auth, deleteBlogById);
blogRouter.post("/toggle-publish", auth, togglePublish);
blogRouter.post("/generate", auth, aiWriteLimit, generateContent);
blogRouter.post("/add-comment", auth, commentLimit, addComment);
blogRouter.post("/comments", getBlogComments);

export default blogRouter;
