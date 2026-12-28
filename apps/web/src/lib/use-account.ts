"use client";

import { useCallback, useEffect, useState } from "react";
import { loadAccount, useCloud, type Account } from "./cloud";

/** Name, friends and email setting of the signed-in person; null until loaded. */
export function useAccount() {
  const { status, userId } = useCloud();
  const [loaded, setLoaded] = useState<{ userId: string; account: Account | null } | null>(null);

  const reload = useCallback(async () => {
    if (status !== "in" || !userId) return;
    try {
      setLoaded({ userId, account: await loadAccount() });
    } catch {
      setLoaded({ userId, account: null });
    }
  }, [status, userId]);

  useEffect(() => {
    let live = true;
    if (status === "in" && userId) {
      loadAccount().then(
        (account) => live && setLoaded({ userId, account }),
        () => live && setLoaded({ userId, account: null }),
      );
    }
    return () => {
      live = false;
    };
  }, [status, userId]);

  const mine = loaded && loaded.userId === userId ? loaded : null;
  return { account: mine?.account ?? null, failed: mine !== null && mine.account === null, reload };
}
