import "server-only";
import { createClient } from "@/lib/supabase/server";

export type MatchItem = {
  id: string;
  fullName: string;
  zone: string;
  photoUrl: string | null;
  matchedAt: string;
};

const PHOTO_URL_TTL_SECONDS = 3600;

/** Matches del usuario actual, del más reciente al más antiguo. */
export async function getMyMatches(): Promise<MatchItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("my_matches");
  if (error) {
    console.error("[matching:matches]", {
      code: error.code,
      message: error.message,
    });
    return [];
  }

  return Promise.all(
    (data ?? []).map(
      async (row: {
        id: string;
        full_name: string | null;
        zone: string;
        photo_path: string | null;
        matched_at: string;
      }) => {
        const { data: signed } = row.photo_path
          ? await supabase.storage
              .from("profile-photos")
              .createSignedUrl(row.photo_path, PHOTO_URL_TTL_SECONDS)
          : { data: null };
        return {
          id: row.id,
          fullName: row.full_name ?? "",
          zone: row.zone,
          photoUrl: signed?.signedUrl ?? null,
          matchedAt: row.matched_at,
        };
      },
    ),
  );
}
