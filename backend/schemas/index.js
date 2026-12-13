const { z } = require("zod");

const title = z
  .string()
  .trim()
  .min(1, "title required")
  .max(80, "title too long");
const content = z
  .string()
  .trim()
  .min(1, "content required")
  .max(500, "content too long");
const priority = z.enum(["low", "medium", "high"]);
const email = z.string().trim().toLowerCase().email("invalid email");

const register = z.object({
  email,
  password: z
    .string()
    .min(8, "password must be at least 8 characters")
    .max(128),
  name: z.string().trim().max(60).optional(),
});

const login = z.object({
  email,
  password: z.string().min(1, "password required").max(128),
});

const boardCreate = z.object({ title });
const boardRename = z.object({ title });
const columnCreate = z.object({ title });
const columnRename = z.object({ title });

const taskCreate = z.object({
  content,
  priority: priority.optional(),
});

const taskUpdate = z
  .object({
    content: content.optional(),
    priority: priority.optional(),
  })
  .refine(
    (value) => value.content !== undefined || value.priority !== undefined,
    { message: "nothing to update" },
  );

const memberAdd = z.object({
  email,
  role: z.enum(["editor", "viewer"]).optional(),
});

module.exports = {
  register,
  login,
  boardCreate,
  boardRename,
  columnCreate,
  columnRename,
  taskCreate,
  taskUpdate,
  memberAdd,
};
