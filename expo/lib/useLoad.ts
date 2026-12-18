import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

import { expireSession } from "./session";
import { isOfflineFailure, isUnauthorizedFailure } from "./session-messages";

export interface LoadState<T> {
  data: T | null;
  loading: boolean;
  failed: boolean;
  /** A falha foi por falta de ligação à internet. */
  offline: boolean;
  refreshing: boolean;
  reload: () => void;
  refresh: () => void;
}

/** Carrega dados quando o ecrã ganha foco (e volta a carregar em silêncio nas visitas seguintes). */
export function useLoad<T>(load: (() => Promise<T>) | null, key: string): LoadState<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(load !== null);
  const [failed, setFailed] = useState(false);
  const [offline, setOffline] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const loadedKey = useRef<string | null>(null);
  const run = useRef(0);

  const start = useCallback(
    (mode: "initial" | "silent" | "pull") => {
      if (!load) {
        setData(null);
        setLoading(false);
        setFailed(false);
        loadedKey.current = null;
        return;
      }
      const id = ++run.current;
      if (mode === "initial") setLoading(true);
      if (mode === "pull") setRefreshing(true);
      setFailed(false);
      load()
        .then((value) => {
          if (run.current !== id) return;
          setData(value);
          loadedKey.current = key;
        })
        .catch((error: unknown) => {
          if (run.current !== id) return;
          if (isUnauthorizedFailure(error)) {
            void expireSession();
            return;
          }
          setOffline(isOfflineFailure(error));
          // Uma atualização silenciosa que falha mantém o que já estava no ecrã.
          if (mode !== "silent") setFailed(true);
        })
        .finally(() => {
          if (run.current !== id) return;
          setLoading(false);
          setRefreshing(false);
        });
    },
    [load, key],
  );

  useFocusEffect(
    useCallback(() => {
      start(loadedKey.current === key ? "silent" : "initial");
    }, [start, key]),
  );

  return {
    data: loadedKey.current === key || !loading ? data : null,
    loading,
    failed,
    offline,
    refreshing,
    reload: () => start("initial"),
    refresh: () => start("pull"),
  };
}
