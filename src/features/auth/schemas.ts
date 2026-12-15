import { z } from "zod";
import { isUniversityEmail } from "./university-email";

// Formato de correo para cualquier cuenta. El dominio universitario solo se exige a estudiantes (ver registerSchema).
const email = z.email({ message: "invalid_email" }).max(254);

const password = z
  .string()
  .min(8, { message: "password_too_short" })
  .max(72, { message: "password_too_long" });

export const loginSchema = z.object({
  email: z.email({ message: "invalid_email" }),
  password: z.string().min(1, { message: "password_required" }),
});

export const registerSchema = z
  .object({
    role: z.enum(["student", "owner"], { message: "role_required" }),
    name: z
      .string()
      .trim()
      .min(2, { message: "name_required" })
      .max(60, { message: "name_too_long" }),
    email,
    password,
  })
  .superRefine((v, ctx) => {
    // Estudiantes: solo correos de la UGR. Propietarios: cualquier correo válido.
    if (v.role === "student" && !isUniversityEmail(v.email)) {
      ctx.addIssue({
        code: "custom",
        message: "not_university_email",
        path: ["email"],
      });
    }
  });

// Recuperar contraseña: cualquier correo válido (propietarios pueden usar Gmail u otro).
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
