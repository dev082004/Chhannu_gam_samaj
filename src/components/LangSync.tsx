"use client";
import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

/** A shared link with ?lang=en keeps the visitor in that language on the next pages too. */
export function LangSync({ current }: { current: string }) {
  const params = useSearchParams();
  const router = useRouter();
  const wanted = params.get("lang");
  useEffect(() => {
    if ((wanted === "gu" || wanted === "en") && wanted !== current) {
      document.cookie = `cgs_lang=${wanted}; path=/; max-age=31536000; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
      router.refresh();
    }
  }, [wanted, current, router]);
  return null;
}
