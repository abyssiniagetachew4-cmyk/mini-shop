import { z } from "zod";

const imageUrl = z
  .string()
  .trim()
  .min(1, "Image is required")
  .max(500)
  .refine(
    (v) => (v.startsWith("/") && !v.startsWith("//")) || v.startsWith("https://"),
    "Image must be a path like /images/products/x.png or an https:// link",
  );

export const productSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  description: z.string().trim().min(1, "Description is required").max(2000),
  category: z.string().trim().min(1, "Category is required").max(50),
  imageUrl,
  priceCents: z.number().int().min(1, "Price must be at least 0.01").max(10_000_000),
  stock: z.number().int().min(0, "Stock cannot be negative").max(100_000),
  active: z.boolean().optional(),
});

// for PATCH: every field is optional, but each one present is still validated
export const productUpdateSchema = productSchema.partial();