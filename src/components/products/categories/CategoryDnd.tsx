import { createContext, useContext, useState, type ReactNode } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type DragMoveEvent,
} from "@dnd-kit/core";
import { GripVertical } from "lucide-react";
import { TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { dropKindFor } from "@/lib/products/categoryMove";

/** Onde se larga: antes da linha (mesmo nível), dentro dela (subcategoria) ou na zona de topo. */
export type CategoryDropTarget =
  | { kind: "before"; targetId: string }
  | { kind: "into"; targetId: string }
  | { kind: "root" };

const ROOT_ID = "__category_root__";


interface DndState {
  activeId: string | null;
  over: CategoryDropTarget | null;
}
const Ctx = createContext<DndState>({ activeId: null, over: null });

// Rato e toque pelo ponteiro; teclado pelo centro mais próximo
const collision: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return hits.length > 0 ? hits : closestCenter(args);
};

export function CategoryDndProvider({
  names,
  onDrop,
  children,
}: {
  names: Map<string, string>;
  onDrop: (activeId: string, target: CategoryDropTarget) => void;
  children: ReactNode;
}) {
  const [state, setState] = useState<DndState>({ activeId: null, over: null });
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 6 } }),
    useSensor(KeyboardSensor),
  );

  const targetOf = (e: DragMoveEvent | DragEndEvent): CategoryDropTarget | null => {
    const over = e.over;
    if (!over) return null;
    if (over.id === ROOT_ID) return { kind: "root" };
    const r = e.active.rect.current.translated;
    const y = r ? r.top + r.height / 2 : over.rect.top + over.rect.height;
    return { kind: dropKindFor(y, over.rect), targetId: String(over.id) };
  };

  const name = (id: string | number | undefined) => names.get(String(id)) ?? "";
  const describe = (t: CategoryDropTarget | null) =>
    !t
      ? "fora de uma categoria"
      : t.kind === "root"
        ? "a zona de categorias principais"
        : t.kind === "before"
          ? `antes de «${name(t.targetId)}»`
          : `dentro de «${name(t.targetId)}»`;

  const announcements: Announcements = {
    onDragStart: ({ active }) => `A mover «${name(active.id)}». Use as setas para escolher o destino, espaço para largar, Esc para cancelar.`,
    onDragOver: (e) => `Destino: ${describe(targetOf(e as unknown as DragMoveEvent))}.`,
    onDragEnd: (e) => `«${name(e.active.id)}» largada em ${describe(targetOf(e as unknown as DragEndEvent))}.`,
    onDragCancel: ({ active }) => `Movimento de «${name(active.id)}» cancelado.`,
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collision}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable:
            "Para mover esta categoria, prima espaço, use as setas e prima espaço para largar. Esc cancela. Também pode usar «Mover para categoria» no menu da linha.",
        },
      }}
      onDragStart={(e) => setState({ activeId: String(e.active.id), over: null })}
      onDragMove={(e) => setState((s) => ({ ...s, over: targetOf(e) }))}
      onDragCancel={() => setState({ activeId: null, over: null })}
      onDragEnd={(e) => {
        const t = targetOf(e);
        const id = String(e.active.id);
        setState({ activeId: null, over: null });
        if (t && !(t.kind !== "root" && t.targetId === id)) onDrop(id, t);
      }}
    >
      <Ctx.Provider value={state}>{children}</Ctx.Provider>
      <DragOverlay>
        {state.activeId ? (
          <div className="rounded-md border bg-background px-3 py-2 text-sm font-medium shadow-lg">
            {name(state.activeId)}
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

/** Linha da tabela que aceita largadas (antes / dentro). */
export function CategoryDropRow({
  id,
  className,
  onClick,
  children,
}: {
  id: string;
  className?: string | undefined;
  onClick?: (() => void) | undefined;
  children: ReactNode;
}) {
  const { setNodeRef } = useDroppable({ id });
  const { activeId, over } = useContext(Ctx);
  const isOver = over && over.kind !== "root" && over.targetId === id && activeId !== id;
  return (
    <TableRow
      ref={setNodeRef}
      onClick={onClick}
      data-drop={isOver ? over!.kind : undefined}
      className={cn(
        className,
        activeId === id && "opacity-40",
        isOver && over!.kind === "into" && "bg-primary/10 ring-2 ring-inset ring-primary",
        isOver && over!.kind === "before" && "border-t-4 border-t-primary",
      )}
    >
      {children}
    </TableRow>
  );
}

/** Pega para arrastar (rato, toque longo ou teclado). */
export function CategoryDragHandle({ id, name }: { id: string; name: string }) {
  const { attributes, listeners, setNodeRef } = useDraggable({ id });
  return (
    <button
      type="button"
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      aria-label={`Arrastar «${name}»`}
      onClick={(e) => e.stopPropagation()}
      className="flex h-8 w-8 touch-none items-center justify-center rounded-xs text-muted-foreground hover:bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring cursor-grab active:cursor-grabbing"
    >
      <GripVertical className="h-4 w-4" />
    </button>
  );
}

/** Zona para tornar a categoria arrastada principal (fica no fim do nível de topo). */
export function CategoryRootDropZone() {
  const { setNodeRef } = useDroppable({ id: ROOT_ID });
  const { activeId, over } = useContext(Ctx);
  if (!activeId) return null;
  return (
    <div
      ref={setNodeRef}
      className={cn(
        "rounded-lg border-2 border-dashed p-3 text-center text-sm text-muted-foreground",
        over?.kind === "root" && "border-primary bg-primary/10 text-foreground",
      )}
    >
      Largue aqui para tornar categoria principal
    </div>
  );
}
