import { z } from "zod";

export const MAX_BODY_BYTES = 16_000;
export const MAX_QUESTION_LENGTH = 1_500;
export const ALLOWED_DOMAINS = ["All", "Education", "Finance", "Healthcare", "Agriculture"];
export const ALLOWED_LANGUAGES = ["English", "Hindi", "Telugu"];

export function stripControlChars(value) {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
}

export const aiChatRequestSchema = z.object({
  question: z
    .string({ error: "Provide a question under 1,500 characters." })
    .transform(stripControlChars)
    .refine((value) => value.length > 0, "Provide a non-empty question.")
    .refine((value) => value.length <= MAX_QUESTION_LENGTH, "Keep your question under 1,500 characters."),
  domain: z.enum(["All", "Education", "Finance", "Healthcare", "Agriculture"]).default("All"),
  language: z.enum(["English", "Hindi", "Telugu"]).optional().default("English"),
});
