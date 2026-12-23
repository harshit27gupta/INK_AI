import Joi from "joi";
import { HttpError } from "./errors.js";

export const validate = (schema, data) => {
  const { error, value } = schema.validate(data ?? {}, { stripUnknown: true });
  if (error) throw new HttpError(400, error.message.replaceAll('"', ""));
  return value;
};

const id = Joi.string().hex().length(24).required();
const email = Joi.string().trim().lowercase().email({ tlds: false }).required();
const page = Joi.number().integer().min(1).default(1);
const limit = Joi.number().integer().min(1).max(100).default(10);

export const CATEGORIES = ["Technology", "Startup", "Lifestyle", "Finance"];

export const schemas = {
  id: Joi.object({ id }),
  blogId: Joi.object({ blog_id: id }),
  page: Joi.object({ page, limit }),
  commentList: Joi.object({ page, limit, approved: Joi.boolean() }),
  blogList: Joi.object({
    page,
    limit,
    q: Joi.string().trim().max(100).allow("").default(""),
    category: Joi.string().valid("All", ...CATEGORIES).default("All"),
  }),
  blog: Joi.object({
    title: Joi.string().trim().max(200).required(),
    subTitle: Joi.string().trim().max(300).required(),
    description: Joi.string().max(1_000_000).required(),
    category: Joi.string().valid(...CATEGORIES).required(),
    isPublished: Joi.boolean().required(),
  }),
  comment: Joi.object({ blog: id, content: Joi.string().trim().max(1000).required() }),
  prompt: Joi.object({ prompt: Joi.string().trim().max(200).required() }),
  login: Joi.object({ email, password: Joi.string().required() }),
  register: Joi.object({
    name: Joi.string().trim().max(60).required(),
    email,
    // bcrypt only reads the first 72 bytes of a password
    password: Joi.string().max(72, "utf8").required(),
  }),
  subscribe: Joi.object({ email }),
};
