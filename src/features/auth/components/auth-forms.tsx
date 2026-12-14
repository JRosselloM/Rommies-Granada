"use client";

import { Link } from "@/i18n/navigation";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  forgotPasswordAction,
  loginAction,
  registerAction,
  resetPasswordAction,
} from "../actions";
import type { AuthFormState } from "../schemas";

const initialState: AuthFormState = { status: "idle" };

type ActionFn = (
  prev: AuthFormState,
  formData: FormData,
) => Promise<AuthFormState>;

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="w-full" disabled={pending}>
      {pending ? "…" : label}
    </Button>
  );
}

function Field({
  name,
  label,
  type = "text",
  autoComplete,
  required = true,
}: {
  name: string;
  label: string;
  type?: string;
  autoComplete?: string;
  required?: boolean;
}) {
  return (
    <label className="flex flex-col gap-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <input
        name={name}
        type={type}
        autoComplete={autoComplete}
        required={required}
        className="border-input bg-background text-foreground focus:border-primary focus:ring-ring/40 h-11 rounded-xl border px-4 transition-colors outline-none focus:ring-3"
      />
    </label>
  );
}

function FormMessage({
  state,
  namespace,
}: {
  state: AuthFormState;
  namespace: "auth";
}) {
  const t = useTranslations(namespace);
  if (state.status === "idle") return null;

  const isError = state.status === "error";
  const text = isError
    ? t(`errors.${state.error ?? "generic"}`, { detail: state.detail ?? "" })
    : t(`success.${state.message ?? "generic"}`);

  return (
    <p
      role={isError ? "alert" : "status"}
      className={`rounded-xl border px-4 py-3 text-sm ${
        isError
          ? "border-destructive/40 bg-destructive/10 text-destructive"
          : "border-like/40 bg-like/10 text-like"
      }`}
    >
      {text}
    </p>
  );
}

function useAuthForm(action: ActionFn, locale: string) {
  const [state, formAction] = useActionState(action, initialState);
  return { state, formAction, locale };
}

export function LoginForm({ locale }: { locale: string }) {
  const t = useTranslations("auth");
  const { state, formAction } = useAuthForm(loginAction, locale);

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <input type="hidden" name="locale" value={locale} />
      <Field
        name="email"
        type="email"
        label={t("fields.email")}
        autoComplete="email"
      />
      <Field
        name="password"
        type="password"
        label={t("fields.password")}
        autoComplete="current-password"
      />
      <FormMessage state={state} namespace="auth" />
      <SubmitButton label={t("login.submit")} />
      <div className="text-muted-foreground flex justify-between text-sm">
        <Link href="/forgot-password" className="hover:text-foreground">
          {t("login.forgot")}
        </Link>
        <Link href="/register" className="hover:text-foreground">
          {t("login.noAccount")}
        </Link>
      </div>
    </form>
  );
}

export function RegisterForm({ locale }: { locale: string }) {
  const t = useTranslations("auth");
  const { state, formAction } = useAuthForm(registerAction, locale);

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <input type="hidden" name="locale" value={locale} />
      <Field name="name" label={t("fields.name")} autoComplete="given-name" />
      <Field
        name="email"
        type="email"
        label={t("fields.universityEmail")}
        autoComplete="email"
      />
      <p className="text-muted-foreground -mt-3 text-xs">
        {t("register.emailHint")}
      </p>
      <Field
        name="password"
        type="password"
        label={t("fields.newPassword")}
        autoComplete="new-password"
      />
      <FormMessage state={state} namespace="auth" />
      <SubmitButton label={t("register.submit")} />
      <p className="text-muted-foreground text-center text-sm">
        {t("register.haveAccount")}{" "}
        <Link href="/login" className="text-foreground hover:underline">
          {t("register.login")}
        </Link>
      </p>
    </form>
  );
}

export function ForgotPasswordForm({ locale }: { locale: string }) {
  const t = useTranslations("auth");
  const { state, formAction } = useAuthForm(forgotPasswordAction, locale);

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <input type="hidden" name="locale" value={locale} />
      <Field
        name="email"
        type="email"
        label={t("fields.universityEmail")}
        autoComplete="email"
      />
      <FormMessage state={state} namespace="auth" />
      <SubmitButton label={t("forgot.submit")} />
      <Link
        href="/login"
        className="text-muted-foreground hover:text-foreground text-center text-sm"
      >
        {t("forgot.back")}
      </Link>
    </form>
  );
}

export function ResetPasswordForm({ locale }: { locale: string }) {
  const t = useTranslations("auth");
  const { state, formAction } = useAuthForm(resetPasswordAction, locale);

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <input type="hidden" name="locale" value={locale} />
      <Field
        name="password"
        type="password"
        label={t("fields.newPassword")}
        autoComplete="new-password"
      />
      <FormMessage state={state} namespace="auth" />
      <SubmitButton label={t("reset.submit")} />
    </form>
  );
}
