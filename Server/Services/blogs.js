import imagekit from "../Configs/imageKit.js";
import Blog from "../Models/Blog.js";
import { HttpError } from "../Middleware/errors.js";
import { validate, schemas } from "../Middleware/validate.js";
import { cleanHtml, excerpt } from "./content.js";

// Shared by the admin and the user "add blog" endpoints.
export const createBlog = async (req, author) => {
  let input;
  try {
    input = JSON.parse(req.body.blog);
  } catch {
    throw new HttpError(400, "All fields are required");
  }
  const blog = validate(schemas.blog, input);
  const description = cleanHtml(blog.description);
  if (!excerpt(description) && !description.includes("<img")) throw new HttpError(400, "Please write something in your post");
  if (!req.file) throw new HttpError(400, "A thumbnail image is required");

  let filePath;
  try {
    ({ filePath } = await imagekit.upload({
      file: req.file.buffer,
      fileName: req.file.originalname,
      folder: "/blogs",
    }));
  } catch (error) {
    console.error("Image upload failed:", error.message);
    throw new HttpError(503, "The image could not be uploaded right now. Please try again later.");
  }
  const image = imagekit.url({
    path: filePath,
    transformation: [{ width: "1280", quality: "auto", format: "webp" }],
  });
  return Blog.create({ ...blog, description, image, author });
};

// One page of posts for the card grid, with a short excerpt instead of the full post.
export const listBlogs = async (filter, { page, limit }) => {
  const [blogs, total] = await Promise.all([
    Blog.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select("title subTitle image description category isPublished createdAt")
      .lean(),
    Blog.countDocuments(filter),
  ]);
  return {
    blogs: blogs.map(({ description, ...blog }) => ({ ...blog, excerpt: excerpt(description) })),
    total,
    page,
    pages: Math.ceil(total / limit),
  };
};

// Loads a post that this user may change: their own, or any post for the admin.
export const findEditableBlog = async (blogId, user) => {
  const blog = await Blog.findById(blogId);
  if (!blog) throw new HttpError(404, "Blog not found");
  if (user.role !== "admin" && String(blog.author) !== user.id) {
    throw new HttpError(403, "You can only change your own blogs");
  }
  return blog;
};
