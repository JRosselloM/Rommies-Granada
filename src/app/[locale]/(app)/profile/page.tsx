import { Suspense } from "react";
import { connection } from "next/server";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { ProfilePhotoForm } from "@/features/profile/components/profile-photo-form";
import { UnblockButton } from "@/features/safety/components/unblock-button";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Locale } from "@/i18n/routing";

export default function ProfilePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <ProfileContent params={params} />
    </Suspense>
  );
}

async function ProfileContent({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  await connection(); // Depende de la sesión: se renderiza en cada petición.
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const t = await getTranslations("profile");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect({ href: "/login", locale });

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, photo_path")
    .eq("id", user!.id)
    .maybeSingle();

  const name =
    (profile?.full_name as string | null) ??
    (user?.user_metadata?.full_name as string | undefined) ??
    user?.email ??
    "";

  let photoUrl: string | null = null;
  if (profile?.photo_path) {
    const { data } = await supabase.storage
      .from("profile-photos")
      .createSignedUrl(profile.photo_path, 3600);
    photoUrl = data?.signedUrl ?? null;
  }

  const { data: blocked } = await supabase.rpc("my_blocked_users");
  const blockedList = (blocked ?? []) as {
    id: string;
    full_name: string | null;
  }[];

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 px-6 py-10">
      <div>
        <h1 className="font-display text-2xl font-black">{t("title")}</h1>
        <p className="text-muted-foreground mt-1 text-sm">{name}</p>
      </div>
      <section className="border-border bg-card/80 flex flex-col gap-4 rounded-3xl border p-6">
        <h2 className="font-display text-lg font-bold">{t("photoTitle")}</h2>
        <p className="text-muted-foreground text-sm">{t("photoHint")}</p>
        <ProfilePhotoForm currentUrl={photoUrl} />
      </section>

      <section className="border-border bg-card/80 flex flex-col gap-4 rounded-3xl border p-6">
        <h2 className="font-display text-lg font-bold">{t("answersTitle")}</h2>
        <p className="text-muted-foreground text-sm">{t("answersHint")}</p>
        <Button
          className="self-start rounded-full"
          nativeButton={false}
          render={<Link href="/profile/answers" />}
        >
          {t("editAnswers")}
        </Button>
      </section>

      <section className="border-border bg-card/80 flex flex-col gap-4 rounded-3xl border p-6">
        <h2 className="font-display text-lg font-bold">{t("blockedTitle")}</h2>
        {blockedList.length === 0 ? (
          <p className="text-muted-foreground text-sm">{t("blockedEmpty")}</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {blockedList.map((b) => (
              <li
                key={b.id}
                className="flex items-center justify-between gap-4"
              >
                <span className="truncate text-sm">
                  {b.full_name || t("anonymous")}
                </span>
                <UnblockButton targetId={b.id} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
