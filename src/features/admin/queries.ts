import "server-only";
import { createClient } from "@/lib/supabase/server";

export type ReportGroup = {
  reportedId: string;
  fullName: string;
  zone: string | null;
  photoPath: string | null;
  photoUrl: string | null;
  reports: { reason: string; details: string | null; createdAt: string }[];
};

const PHOTO_URL_TTL_SECONDS = 1800;

/** Reportes abiertos agrupados por persona reportada. Solo funciona para administradores (RLS). */
export async function getOpenReportGroups(): Promise<ReportGroup[]> {
  const supabase = await createClient();

  const { data: reports, error } = await supabase
    .from("reports")
    .select("reported_id, reason, details, created_at")
    .eq("status", "open")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) {
    console.error("[admin:reports]", {
      code: error.code,
      message: error.message,
    });
    return [];
  }
  if (!reports || reports.length === 0) return [];

  const ids = [...new Set(reports.map((r) => r.reported_id as string))];
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, full_name, zone, photo_path")
    .in("id", ids);
  const byId = new Map((profiles ?? []).map((p) => [p.id as string, p]));

  const groups = new Map<string, ReportGroup>();
  for (const r of reports) {
    const id = r.reported_id as string;
    if (!groups.has(id)) {
      const p = byId.get(id);
      groups.set(id, {
        reportedId: id,
        fullName: (p?.full_name as string | null) ?? "",
        zone: (p?.zone as string | null) ?? null,
        photoPath: (p?.photo_path as string | null) ?? null,
        photoUrl: null,
        reports: [],
      });
    }
    groups.get(id)!.reports.push({
      reason: r.reason as string,
      details: (r.details as string | null) ?? null,
      createdAt: r.created_at as string,
    });
  }

  return Promise.all(
    [...groups.values()].map(async (g) => {
      const { data } = g.photoPath
        ? await supabase.storage
            .from("profile-photos")
            .createSignedUrl(g.photoPath, PHOTO_URL_TTL_SECONDS)
        : { data: null };
      return { ...g, photoUrl: data?.signedUrl ?? null };
    }),
  );
}

/** ¿Es el usuario actual administrador? */
export async function isAdmin(): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("is_admin");
  return data === true;
}

export type Metrics = {
  users: number;
  onboarded: number;
  with_photo: number;
  likes: number;
  swipes: number;
  matches: number;
  open_reports: number;
  blocks: number;
};

/** Contadores del piloto. Solo funciona para administradores (la función lo comprueba). */
export async function getMetrics(): Promise<Metrics | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_metrics");
  if (error) {
    console.error("[admin:metrics]", {
      code: error.code,
      message: error.message,
    });
    return null;
  }
  return data as Metrics;
}
