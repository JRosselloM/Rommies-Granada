"use client";

import { useRouter } from "next/navigation";
import { SafetyMenu } from "./safety-menu";

/** Menú de seguridad para la lista de matches: al bloquear, se recarga la lista. */
export function MatchSafetyMenu({
  targetId,
  targetName,
}: {
  targetId: string;
  targetName: string;
}) {
  const router = useRouter();
  return (
    <SafetyMenu
      targetId={targetId}
      targetName={targetName}
      onRemoved={() => router.refresh()}
    />
  );
}
