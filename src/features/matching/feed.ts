import "server-only";
import { createClient } from "@/lib/supabase/server";
import { fromColumns } from "@/features/onboarding/schema";
import {
  compareProfiles,
  type MatchProfile,
  type MatchReason,
} from "./compatibility";

export type FeedItem = {
  id: string;
  fullName: string;
  score: number;
  zone: string;
  interests: string[];
  photoUrl: string | null;
  reasons: MatchReason[];
};

const FEED_SIZE = 20;
const PHOTO_URL_TTL_SECONDS = 3600;

export type FeedFilters = {
  zone?: string;
  minScore?: number;
};

/** Devuelve los perfiles compatibles con el usuario actual, ordenados por puntuación. */
export async function getFeed(
  filters: FeedFilters = {},
): Promise<FeedItem[] | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: me } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();
  if (!me?.onboarding_completed_at) return null;

  const { data: candidates, error } = await supabase.rpc("feed_candidates", {
    max_rows: 200,
  });
  if (error) {
    console.error("[matching:feed]", {
      code: error.code,
      message: error.message,
    });
    return [];
  }

  const viewer = toMatchProfile(fromColumns(me as Record<string, unknown>));

  type Scored = FeedItem & { photoPath: string | null; compatible: boolean };
  const scored: Scored[] = (candidates ?? []).map(
    (row: Record<string, unknown>) => {
      const camel = fromColumns(row);
      const candidate = toMatchProfile(camel);
      const result = compareProfiles(viewer, candidate);
      return {
        id: candidate.id,
        fullName: String(camel.fullName ?? ""),
        score: result.score,
        zone: candidate.zone,
        interests: candidate.interests,
        photoPath: (camel.photoPath as string | null) ?? null,
        compatible: result.compatible,
        reasons: result.reasons,
      };
    },
  );

  const top = scored
    .filter((c) => c.compatible)
    .filter((c) => !filters.zone || c.zone === filters.zone)
    .filter((c) => c.score >= (filters.minScore ?? 0))
    .sort((a, b) => b.score - a.score)
    .slice(0, FEED_SIZE);

  // Enlaces temporales solo para las fotos que se muestran (no para los 200 candidatos).
  return Promise.all(
    top.map(
      async ({ id, fullName, score, zone, interests, photoPath, reasons }) => {
        const { data } = photoPath
          ? await supabase.storage
              .from("profile-photos")
              .createSignedUrl(photoPath, PHOTO_URL_TTL_SECONDS)
          : { data: null };
        return {
          id,
          fullName,
          score,
          zone,
          interests,
          photoUrl: data?.signedUrl ?? null,
          reasons,
        };
      },
    ),
  );
}

function toMatchProfile(p: Record<string, unknown>): MatchProfile {
  return {
    id: String(p.id),
    budgetMin: Number(p.budgetMin),
    budgetMax: Number(p.budgetMax),
    zone: String(p.zone),
    moveInDate: String(p.moveInDate),
    schedule: p.schedule as MatchProfile["schedule"],
    tidiness: Number(p.tidiness),
    smoking: p.smoking as MatchProfile["smoking"],
    socialStyle: p.socialStyle as MatchProfile["socialStyle"],
    pets: p.pets as MatchProfile["pets"],
    interests: (p.interests as string[] | null) ?? [],
    dealbreakers: (p.dealbreakers as string[] | null) ?? [],
  };
}
