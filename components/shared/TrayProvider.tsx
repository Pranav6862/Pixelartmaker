"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  addTrayItem,
  clearTrayItems,
  getTrayItem,
  listTrayItems,
  removeTrayItem,
  trayAvailable,
  TrayError,
  type TrayItem,
} from "@/lib/tray-store";
import { TrayContext, type TrayContextValue } from "@/lib/tray-context";
import { dispatchTrayFile } from "@/lib/use-tray-handoff";
import TrayPanel from "@/components/shared/TrayPanel";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

export default function TrayProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/";
  const [ready, setReady] = useState(false);
  const [available, setAvailable] = useState(false);
  const [items, setItems] = useState<TrayItem[]>([]);
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState<((file: File) => void) | null>(null);
  const [message, setMessage] = useState("");
  const messageTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const announce = useCallback((text: string) => {
    setMessage(text);
    if (messageTimer.current) clearTimeout(messageTimer.current);
    messageTimer.current = setTimeout(() => setMessage(""), 5000);
  }, []);

  const refresh = useCallback(async () => {
    try {
      setItems(await listTrayItems());
    } catch {
      setItems([]);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const usable = await trayAvailable();
      if (cancelled) return;
      setAvailable(usable);
      if (usable) await refresh();
      if (!cancelled) setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [refresh]);

  useEffect(() => () => {
    if (messageTimer.current) clearTimeout(messageTimer.current);
  }, []);

  /* ------------------------------------------------------------------ *
   * Arriving from another page: a tool asked for /<tool>?tray=<id>.
   * Read the query ourselves instead of useSearchParams, which would force
   * a Suspense boundary around every statically exported page.
   * ------------------------------------------------------------------ */
  useEffect(() => {
    if (!ready) return;
    const id = new URLSearchParams(window.location.search).get("tray");
    if (!id) return;
    let cancelled = false;

    const cleanUrl = () => {
      const url = new URL(window.location.href);
      url.searchParams.delete("tray");
      window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
    };

    (async () => {
      let item: TrayItem | null = null;
      try {
        item = await getTrayItem(id);
      } catch {
        item = null;
      }
      if (cancelled) return;
      if (!item) {
        cleanUrl();
        announce("That image is no longer in the Tray.");
        return;
      }
      const file = new File([item.blob], item.name, { type: item.type });
      const label = item.name;
      let handled = false;
      // The tool needs a tick to lay out before it can claim the file.
      for (let attempt = 0; attempt < 8 && !handled; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, attempt === 0 ? 60 : 120));
        if (cancelled) return;
        handled = dispatchTrayFile(file);
      }
      cleanUrl();
      if (handled) {
        announce(`Loaded ${label} from the Tray.`);
      } else {
        announce(`${label} is in the Tray. Open a tool to use it.`);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [ready, pathname, announce]);

  const save = useCallback<TrayContextValue["save"]>(
    async ({ blob, name, source }) => {
      try {
        const { replaced } = await addTrayItem({ blob, name, source });
        await refresh();
        announce(replaced ? `${name} was updated in the Tray.` : `${name} saved to the Tray.`);
        return true;
      } catch (error) {
        announce(error instanceof TrayError ? error.message : "The image could not be saved to the Tray.");
        return false;
      }
    },
    [announce, refresh],
  );

  const remove = useCallback(
    async (id: string) => {
      try {
        await removeTrayItem(id);
      } catch {
        /* the list refresh below still shows the truth */
      }
      await refresh();
    },
    [refresh],
  );

  const clear = useCallback(async () => {
    try {
      await clearTrayItems();
    } catch {
      /* fall through to the refresh */
    }
    await refresh();
    announce("Tray cleared.");
  }, [announce, refresh]);

  const requestPick = useCallback((handler: (file: File) => void) => {
    setPick(() => handler);
    setOpen(true);
  }, []);

  const cancelPick = useCallback(() => setPick(null), []);

  const setOpenSafely = useCallback((next: boolean) => {
    setOpen(next);
    if (!next) setPick(null);
  }, []);

  const value = useMemo<TrayContextValue>(
    () => ({
      ready,
      available,
      items,
      open,
      setOpen: setOpenSafely,
      save,
      remove,
      clear,
      requestPick,
      cancelPick,
      picking: Boolean(pick),
      announce,
    }),
    [ready, available, items, open, setOpenSafely, save, remove, clear, requestPick, cancelPick, pick, announce],
  );

  return (
    <TrayContext.Provider value={value}>
      {children}
      {available ? (
        <TrayPanel
          basePath={basePath}
          onPick={(file) => {
            const handler = pick;
            setPick(null);
            setOpen(false);
            handler?.(file);
          }}
        />
      ) : null}
      <p role="status" aria-live="polite" className="sr-only">
        {message}
      </p>
    </TrayContext.Provider>
  );
}
