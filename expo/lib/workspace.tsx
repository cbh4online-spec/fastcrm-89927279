import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { listWorkspaces, type ListWorkspacesOutput } from "./api.gen";
import { useAppSession } from "./session";

type Workspace = ListWorkspacesOutput["workspaces"][number];

interface WorkspaceState {
  workspaces: Workspace[];
  current: Workspace | null;
  loading: boolean;
  failed: boolean;
  select: (id: string) => void;
  reload: () => void;
}

const STORAGE_KEY = "fastcrm.workspaceId";

const WorkspaceContext = createContext<WorkspaceState>({
  workspaces: [],
  current: null,
  loading: false,
  failed: false,
  select: () => {},
  reload: () => {},
});

/** O espaço de trabalho em que a pessoa está a trabalhar; fica guardado neste telemóvel. */
export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const session = useAppSession();
  const signedIn = session.status === "signedIn";
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!signedIn) {
      setWorkspaces([]);
      setSelectedId(null);
      setFailed(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setFailed(false);
    Promise.all([listWorkspaces(), AsyncStorage.getItem(STORAGE_KEY)])
      .then(([result, stored]) => {
        if (cancelled) return;
        setWorkspaces(result.workspaces);
        setSelectedId(stored);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [signedIn, attempt]);

  const select = useCallback((id: string) => {
    setSelectedId(id);
    void AsyncStorage.setItem(STORAGE_KEY, id);
  }, []);

  const value = useMemo<WorkspaceState>(() => {
    const current = workspaces.find((workspace) => workspace.id === selectedId) ?? workspaces[0] ?? null;
    return { workspaces, current, loading, failed, select, reload: () => setAttempt((n) => n + 1) };
  }, [workspaces, selectedId, loading, failed, select]);

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceState {
  return useContext(WorkspaceContext);
}
