import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

interface PaletteApi {
  open: boolean;
  /** Pre-filter hint when opening from context strip. */
  filter: "all" | "notes" | "projects";
  openPalette: (opts?: { filter?: "all" | "notes" | "projects" }) => void;
  closePalette: () => void;
}

const Ctx = createContext<PaletteApi | null>(null);

export function PaletteProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<"all" | "notes" | "projects">("all");

  const openPalette = useCallback(
    (opts?: { filter?: "all" | "notes" | "projects" }) => {
      setFilter(opts?.filter ?? "all");
      setOpen(true);
    },
    [],
  );

  const closePalette = useCallback(() => {
    setOpen(false);
    setFilter("all");
  }, []);

  const value = useMemo(
    () => ({
      open,
      filter,
      openPalette,
      closePalette,
    }),
    [open, filter, openPalette, closePalette],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePalette(): PaletteApi {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("usePalette must be used within PaletteProvider");
  return ctx;
}
