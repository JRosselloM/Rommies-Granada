import { z } from "zod";
import { isUniversityEmail } from "./university-email";

const email = z
  .email({ message: "invalid_email" })
  .max(254)
  .refine(isUniversityEmail, { message: "not_university_email" });

const password = z
  .string()
  .min(8, { message: "password_too_short" })
  .max(72, { message: "password_too_long" });

export const loginSchema = z.object({
  email: z.email({ message: "invalid_email" }),
  password: z.string().min(1, { message: "password_required" }),
});

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { message: "name_required" })
    .max(60, { message: "name_too_long" }),
  email,
  password,
});

export const forgotPasswordSchema = z.object({
  email,
});

export const resetPasswordSchema = z.object({
  password,
});

export type AuthErrorKey = string;
export type AuthFormState = {
  status: "idle" | "error" | "success";
  error?: AuthErrorKey;
  detail?: string;
  message?: string;
};
