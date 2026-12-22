import { useMemo, useState } from "react";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { categoryStoreStatus } from "@/lib/store/categoryTree";
import {
  buildCategoryTree,
  eligibleParentOptions,
  type CategoryTreeNode,
} from "@/lib/products/categoryOptions";
import { countProductsByCategory } from "@/lib/products/categoryCounts";
import {
  MOVE_BLOCK_MESSAGE,
  buildMoveBefore,
  buildMoveRequest,
  buildStep,
  isNoopMove,
  moveBlockReason,
  moveImpact,
  needsConfirmation,
  type MoveImpact,
  type MoveRequest,
} from "@/lib/products/categoryMove";
import {
  CategoryDndProvider,
  CategoryDragHandle,
  CategoryDropRow,
  CategoryRootDropZone,
  type CategoryDropTarget,
} from "./categories/CategoryDnd";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Plus,
  Edit2,
  Trash2,
  MoreHorizontal,
  Package,
  Eye,
  ImageIcon,
  Store,
  FolderPlus,
  FolderInput,
  ArrowUp,
  ArrowDown,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useProductCategoriesList,
  useProductCategoryRows,
  useDeleteProductCategory,
  useUpdateProductCategory,
  useMoveProductCategory,
  countProductsInCategories,
  ProductCategory,
} from "@/hooks/useProductCategories";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { CategoryDialog } from "./CategoryDialog";
import { CategoryProductsSheet } from "./CategoryProductsSheet";
import { CreateProductDialog } from "./CreateProductDialog";
import { ProductDetailDialog } from "./ProductDetailDialog";
import type { Product } from "@/types/product";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export function CategoriesTabContent() {
  const { data: categories, isLoading } = useProductCategoriesList();
  const { currentWorkspace } = useWorkspace();
  // Estado na loja online (a própria + categorias acima). Não mexe em «Ativo» nem na publicação dos produtos.
  const storeStatus = useMemo(
    () =>
      categoryStoreStatus(
        (categories ?? []) as any,
        currentWorkspace?.id ?? "",
      ),
    [categories, currentWorkspace?.id],
  );
  // Lista em árvore: cada subcategoria logo abaixo da sua categoria superior, com recuo
  const ordered = useMemo(() => {
    const byId = new Map((categories ?? []).map((c) => [c.id, c]));
    const out: { category: ProductCategory; depth: number }[] = [];
    const walk = (nodes: CategoryTreeNode[]) =>
      nodes.forEach((n) => {
        const c = byId.get(n.id);
        if (c) out.push({ category: c, depth: n.depth });
        walk(n.children);
      });
    walk(buildCategoryTree((categories ?? []) as any));
    return out;
  }, [categories]);
  const { data: productRows, isError: countsFailed } = useProductCategoryRows();
  const productCounts = useMemo(
    () =>
      productRows
        ? countProductsByCategory(categories ?? [], productRows)
        : null,
    [categories, productRows],
  );
  const deleteCategory = useDeleteProductCategory();
  const updateCategory = useUpdateProductCategory();
  const moveCategory = useMoveProductCategory();
  const all = useMemo(() => categories ?? [], [categories]);
  const names = useMemo(() => new Map(all.map((c) => [c.id, c.name])), [all]);

  // Mover / reordenar: bloqueia o impossível, pede confirmação quando afeta produtos ou a loja
  const [pendingMove, setPendingMove] = useState<{
    req: MoveRequest;
    impact: MoveImpact;
    products: number;
  } | null>(null);
  const [moveDialogFor, setMoveDialogFor] = useState<ProductCategory | null>(
    null,
  );
  const [moveDestination, setMoveDestination] = useState<string>("__root__");

  const requestMove = async (req: MoveRequest | null) => {
    if (!req) return;
    const blocked = moveBlockReason(all, req.categoryId, req.newParentId);
    if (blocked) {
      toast.error(MOVE_BLOCK_MESSAGE[blocked]);
      return;
    }
    if (isNoopMove(all, req)) return;
    const impact = moveImpact(all, req);
    let products = 0;
    if (impact.changesLevel) {
      try {
        products = await countProductsInCategories(
          currentWorkspace?.id ?? "",
          impact.subtreeIds,
        );
      } catch {
        products = -1; // não foi possível contar: confirmar por precaução
      }
    }
    if (needsConfirmation(impact, products) || products < 0)
      setPendingMove({ req, impact, products });
    else moveCategory.mutate(req);
  };

  const handleDrop = (activeId: string, target: CategoryDropTarget) => {
    if (target.kind === "root")
      void requestMove(buildMoveRequest(all, activeId, null));
    else if (target.kind === "into")
      void requestMove(buildMoveRequest(all, activeId, target.targetId));
    else void requestMove(buildMoveBefore(all, activeId, target.targetId));
  };

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] =
    useState<ProductCategory | null>(null);
  const [newParentId, setNewParentId] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [categoryToDelete, setCategoryToDelete] =
    useState<ProductCategory | null>(null);

  // Products sheet state
  const [productsSheetOpen, setProductsSheetOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] =
    useState<ProductCategory | null>(null);
  const [viewProduct, setViewProduct] = useState<Product | null>(null);
  const [editProduct, setEditProduct] = useState<Product | null>(null);

  const handleEdit = (category: ProductCategory) => {
    setEditingCategory(category);
    setDialogOpen(true);
  };

  const handleDelete = (category: ProductCategory) => {
    setCategoryToDelete(category);
    setDeleteDialogOpen(true);
  };

  const handleViewProducts = (category: ProductCategory) => {
    setSelectedCategory(category);
    setProductsSheetOpen(true);
  };

  const confirmDelete = async () => {
    if (categoryToDelete) {
      await deleteCategory.mutateAsync(categoryToDelete.id);
      setDeleteDialogOpen(false);
      setCategoryToDelete(null);
    }
  };

  const handleDialogClose = () => {
    setDialogOpen(false);
    setEditingCategory(null);
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-40" />
        </div>
        <div className="border rounded-lg">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="flex items-center gap-4 p-4 border-b last:border-b-0"
            >
              <Skeleton className="h-6 w-6 rounded-full" />
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-4 w-32 ml-auto" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const deleteOwnTotal = categoryToDelete
    ? (productCounts?.get(categoryToDelete.id)?.ownTotal ?? 0)
    : 0;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Categorias de Produtos
          </h2>
          <p className="text-sm text-muted-foreground">
            Gerir as categorias para organizar os seus produtos
          </p>
        </div>
        <Button onClick={() => setDialogOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          Nova Categoria
        </Button>
      </div>

      {categories && categories.length > 0 ? (
        <CategoryDndProvider names={names} onDrop={handleDrop}>
          <p className="text-xs text-muted-foreground">
            Arraste pela pega para reordenar (largar no topo de uma linha) ou
            para tornar subcategoria (largar em cima da linha). No telemóvel,
            mantenha o dedo na pega. Também pode usar «Mover para categoria»,
            «Subir» e «Descer» no menu de cada linha. A ordem definida aqui é a
            ordem da loja online.
          </p>
          <CategoryRootDropZone />
          <div className="border rounded-lg bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[44px]">
                    <span className="sr-only">Mover</span>
                  </TableHead>
                  <TableHead className="w-[60px]">Imagem</TableHead>
                  <TableHead>Nome</TableHead>
                  <TableHead>Descrição</TableHead>
                  <TableHead className="text-center">Produtos</TableHead>
                  <TableHead className="text-center">Estado</TableHead>
                  <TableHead className="text-center">Loja online</TableHead>
                  <TableHead className="w-[100px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ordered.map(({ category, depth }) => (
                  <CategoryDropRow
                    key={category.id}
                    id={category.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => handleViewProducts(category)}
                  >
                    <TableCell className="px-1">
                      <CategoryDragHandle
                        id={category.id}
                        name={category.name}
                      />
                    </TableCell>
                    <TableCell>
                      {category.image_url ? (
                        <div className="w-10 h-10 rounded-lg bg-muted/50 overflow-hidden flex items-center justify-center">
                          <img
                            src={category.image_url}
                            alt={category.name}
                            className="max-w-full max-h-full object-contain"
                          />
                        </div>
                      ) : (
                        <div
                          className="w-10 h-10 rounded-lg flex items-center justify-center"
                          style={{
                            backgroundColor: category.color || "#3B82F6",
                          }}
                        >
                          <ImageIcon className="h-5 w-5 text-white/80" />
                        </div>
                      )}
                    </TableCell>
                    <TableCell
                      className="font-medium"
                      style={{ paddingLeft: 16 + depth * 20 }}
                    >
                      {depth > 0 && (
                        <span className="mr-1 text-muted-foreground">└</span>
                      )}
                      {category.name}
                      {category.parent_id &&
                        storeStatus.get(category.id)?.path && (
                          <div className="text-xs font-normal text-muted-foreground">
                            {storeStatus.get(category.id)!.path}
                          </div>
                        )}
                    </TableCell>
                    <TableCell className="text-muted-foreground max-w-[300px] truncate">
                      {category.description || "—"}
                    </TableCell>
                    <TableCell className="text-center">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="gap-1.5"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleViewProducts(category);
                        }}
                      >
                        <Package className="h-4 w-4 text-muted-foreground" />
                        <span>
                          {productCounts
                            ? (productCounts.get(category.id)?.active ?? 0)
                            : countsFailed
                              ? "—"
                              : "…"}
                        </span>
                        <Eye className="h-3 w-3 ml-1 text-muted-foreground" />
                      </Button>
                      {(() => {
                        const c = productCounts?.get(category.id);
                        return c && c.total > c.active ? (
                          <div className="text-xs text-muted-foreground whitespace-nowrap">
                            {c.total} com não ativos
                          </div>
                        ) : null;
                      })()}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge
                        variant={category.is_active ? "default" : "secondary"}
                      >
                        {category.is_active ? "Ativo" : "Inativo"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div
                            className="inline-flex"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Switch
                              checked={category.store_visible ?? true}
                              onCheckedChange={(checked) =>
                                updateCategory.mutate({
                                  id: category.id,
                                  store_visible: checked,
                                })
                              }
                            />
                          </div>
                        </TooltipTrigger>
                        <TooltipContent>
                          {category.store_visible !== false
                            ? "Mostrar na loja online (desligue para ocultar da loja online)"
                            : "Ocultar da loja online (ligue para mostrar na loja online)"}
                        </TooltipContent>
                      </Tooltip>
                      <div className="mt-1 text-[11px] leading-tight text-muted-foreground">
                        {category.store_visible === false
                          ? "Oculta da loja online"
                          : storeStatus.get(category.id)?.blockedBy
                            ? `Oculta: «${storeStatus.get(category.id)!.blockedBy!.name}» está ${
                                storeStatus.get(category.id)!.blockedBy!
                                  .reason === "hidden"
                                  ? "oculta"
                                  : "inativa"
                              }`
                            : "Mostrar na loja online"}
                      </div>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          asChild
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => handleViewProducts(category)}
                          >
                            <Eye className="h-4 w-4 mr-2" />
                            Ver Produtos
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleEdit(category)}
                          >
                            <Edit2 className="h-4 w-4 mr-2" />
                            Editar
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => {
                              setEditingCategory(null);
                              setNewParentId(category.id);
                              setDialogOpen(true);
                            }}
                          >
                            <FolderPlus className="h-4 w-4 mr-2" />
                            Nova subcategoria
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => {
                              setMoveDestination(
                                category.parent_id ?? "__root__",
                              );
                              // Abrir o diálogo só depois de o menu fechar (o foco do menu e o do diálogo não se cruzam)
                              setTimeout(() => setMoveDialogFor(category), 0);
                            }}
                          >
                            <FolderInput className="h-4 w-4 mr-2" />
                            Mover para categoria…
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            disabled={!buildStep(all, category.id, -1)}
                            onClick={() =>
                              void requestMove(buildStep(all, category.id, -1))
                            }
                          >
                            <ArrowUp className="h-4 w-4 mr-2" />
                            Subir
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            disabled={!buildStep(all, category.id, 1)}
                            onClick={() =>
                              void requestMove(buildStep(all, category.id, 1))
                            }
                          >
                            <ArrowDown className="h-4 w-4 mr-2" />
                            Descer
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleDelete(category)}
                            className="text-destructive focus:text-destructive"
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Eliminar
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </CategoryDropRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CategoryDndProvider>
      ) : (
        <div className="border rounded-lg bg-card p-12 text-center">
          <div className="mx-auto w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-4">
            <Package className="h-6 w-6 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-medium text-foreground mb-1">
            Nenhuma categoria criada
          </h3>
          <p className="text-sm text-muted-foreground mb-4">
            Crie categorias para organizar melhor os seus produtos
          </p>
          <Button onClick={() => setDialogOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Criar Primeira Categoria
          </Button>
        </div>
      )}

      <CategoryDialog
        open={dialogOpen}
        onOpenChange={handleDialogClose}
        category={editingCategory}
        defaultParentId={editingCategory ? null : newParentId}
      />

      {/* Products Sheet */}
      <CategoryProductsSheet
        open={productsSheetOpen}
        onOpenChange={setProductsSheetOpen}
        category={selectedCategory}
        categories={categories || []}
        onCategoryChange={setSelectedCategory}
        onViewProduct={setViewProduct}
        onEditProduct={setEditProduct}
      />

      {/* Product Detail Dialog */}
      {viewProduct && (
        <ProductDetailDialog
          productId={viewProduct.id}
          open={!!viewProduct}
          onOpenChange={(open) => !open && setViewProduct(null)}
        />
      )}

      {/* Product Edit Dialog */}
      {editProduct && (
        <CreateProductDialog
          open={!!editProduct}
          onOpenChange={(open) => !open && setEditProduct(null)}
          product={editProduct}
        />
      )}

      {/* «Mover para categoria…» (alternativa ao arrastar, com teclado e no telemóvel) */}
      <Dialog
        open={!!moveDialogFor}
        onOpenChange={(o) => !o && setMoveDialogFor(null)}
      >
        <DialogContent onClick={(e) => e.stopPropagation()}>
          <DialogHeader>
            <DialogTitle>Mover «{moveDialogFor?.name}»</DialogTitle>
            <DialogDescription>
              Escolha onde fica. As subcategorias vão junto. Os produtos, o
              endereço e o nome não mudam.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="move-category-destination">Fica dentro de</Label>
            <select
              id="move-category-destination"
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={moveDestination}
              onChange={(e) => setMoveDestination(e.target.value)}
            >
              <option value="__root__">
                — Categoria principal (sem categoria acima) —
              </option>
              {moveDialogFor &&
                eligibleParentOptions(all, moveDialogFor.id).map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.path}
                  </option>
                ))}
            </select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMoveDialogFor(null)}>
              Cancelar
            </Button>
            <Button
              onClick={() => {
                const cat = moveDialogFor;
                setMoveDialogFor(null);
                if (cat) {
                  const dest =
                    moveDestination === "__root__" ? null : moveDestination;
                  void requestMove(buildMoveRequest(all, cat.id, dest));
                }
              }}
            >
              Mover
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmação quando o movimento afeta produtos, a loja ou repete um nome */}
      <AlertDialog
        open={!!pendingMove}
        onOpenChange={(o) => !o && setPendingMove(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Mover «{pendingMove ? names.get(pendingMove.req.categoryId) : ""}
              »?
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm">
                <p>
                  Novo caminho: <strong>{pendingMove?.impact.newPath}</strong>
                </p>
                {pendingMove && pendingMove.products > 0 && (
                  <p>
                    {pendingMove.products} produto(s) desta categoria
                    {pendingMove.impact.subtreeIds.length > 1
                      ? " e das suas subcategorias"
                      : ""}{" "}
                    passam a aparecer neste caminho. Continuam ligados à mesma
                    categoria; os endereços da loja não mudam.
                  </p>
                )}
                {pendingMove && pendingMove.products < 0 && (
                  <p>Não foi possível contar os produtos afetados.</p>
                )}
                {pendingMove?.impact.hiddenBy && (
                  <p className="flex items-start gap-1 text-amber-600">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />«
                    {pendingMove.impact.hiddenBy.name}» está{" "}
                    {pendingMove.impact.hiddenBy.reason === "hidden"
                      ? "oculta da loja online"
                      : "inativa"}
                    : esta categoria e os seus produtos deixam de aparecer na
                    loja.
                  </p>
                )}
                {pendingMove?.impact.nameClash && (
                  <p className="flex items-start gap-1 text-amber-600">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    Já existe outra categoria com este nome no destino. Nada é
                    fundido: ficam duas categorias com o mesmo nome.
                  </p>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (pendingMove) moveCategory.mutate(pendingMove.req);
                setPendingMove(null);
              }}
            >
              Mover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar categoria?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. A categoria "
              {categoryToDelete?.name}" será permanentemente eliminada.
              {deleteOwnTotal > 0 && (
                <span className="block mt-2 font-medium text-destructive">
                  Atenção: Esta categoria tem {deleteOwnTotal} produto(s)
                  associado(s), incluindo inativos e arquivados.
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
