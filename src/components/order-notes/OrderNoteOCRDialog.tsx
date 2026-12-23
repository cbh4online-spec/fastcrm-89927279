import type { ReactNode } from "react";
import { useState, useCallback, useRef, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useQuery } from "@tanstack/react-query";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  ScanText, Upload, Camera, Loader2, AlertTriangle, CheckCircle2,
  Trash2, Image as ImageIcon, Sparkles, Check, X as XIcon,
  User as UserIcon, Search,
} from "lucide-react";
import { toast } from "sonner";
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from "@/components/ui/command";
import { useClientUsers } from "@/hooks/useClientUsers";
import type { ClientUser } from "@/types/client-user";

export interface OCRLineItemDraft {
  product_id: string | null;
  product_name: string;
  product_sku: string | null;
  product_image_url: string | null;
  quantity: number;
  unit_price_net: number;
  vat_rate: number;
  notes: string | null;
}

interface ParsedItem {
  sku: string | null;
  product_name: string;
  quantity: number;
  unit_price_net: number | null;
  vat_rate: number | null;
  price_includes_vat: boolean;
  line_total: number | null;
  notes: string | null;
  confidence: string;
  // matching state
  matched_product_id?: string | null | undefined;
  matched_image_url?: string | null | undefined;
  matched_name?: string | null | undefined;
  matched_sku?: string | null | undefined;
  suggestions?: Array<{ id: string; name: string; sku: string | null; image_url: string | null; base_price: number | null; reason: string; score: number }> | undefined;
  confirmed?: boolean | undefined;
  include: boolean;
}

interface CatalogProduct {
  id: string;
  name: string;
  sku: string | null;
  base_price: number | null;
  images: string[] | null;
  primary_image_index: number | null;
}

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onConfirm: (items: OCRLineItemDraft[], opts?: { clientUserId?: string | undefined }) => void;
}

function fileToBase64(file: File): Promise<{ base64: string; mime: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Erro ao ler ficheiro"));
    reader.onload = () => {
      const result = reader.result as string;
      const [meta, b64] = result.split(",");
      const mimeMatch = meta!.match(/data:(.*?);base64/);
      resolve({ base64: b64!, mime: mimeMatch?.[1] ?? file.type });
    };
    reader.readAsDataURL(file);
  });
}

// Reduz imagens grandes antes de enviar para a IA: acelera muito a OCR.
async function compressImage(file: File, maxDim = 1600, quality = 0.82): Promise<{ base64: string; mime: string }> {
  if (!file.type.startsWith("image/")) return fileToBase64(file);
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return fileToBase64(file);
    ctx.drawImage(bitmap, 0, 0, w, h);
    const blob: Blob | null = await new Promise((res) =>
      canvas.toBlob((b) => res(b), "image/jpeg", quality)
    );
    if (!blob) return fileToBase64(file);
    const buf = await blob.arrayBuffer();
    let bin = "";
    const bytes = new Uint8Array(buf);
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]!);
    return { base64: btoa(bin), mime: "image/jpeg" };
  } catch {
    return fileToBase64(file);
  }
}

function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function productImage(p: CatalogProduct): string | null {
  return p.images?.[p.primary_image_index ?? 0] ?? p.images?.[0] ?? null;
}

interface Suggestion {
  id: string;
  name: string;
  sku: string | null;
  image_url: string | null;
  base_price: number | null;
  reason: string;
  score: number;
}

function findSuggestions(item: ParsedItem, products: CatalogProduct[]): Suggestion[] {
  if (!products.length) return [];
  const out = new Map<string, Suggestion>();
  const add = (p: CatalogProduct, reason: string, score: number) => {
    const cur = out.get(p.id);
    if (!cur || score > cur.score) {
      out.set(p.id, {
        id: p.id, name: p.name, sku: p.sku,
        image_url: productImage(p), base_price: p.base_price,
        reason, score,
      });
    }
  };

  // 1) SKU exato
  const skuRaw = (item.sku ?? "").trim().toLowerCase();
  if (skuRaw) {
    for (const p of products) {
      if (p.sku?.trim().toLowerCase() === skuRaw) add(p, "SKU exato", 1.0);
    }
  }

  // 2) Sufixo numérico — qualquer sequência de >=2 dígitos no SKU OCR ou no nome
  const haystack = `${item.sku ?? ""} ${item.product_name ?? ""}`;
  const digitGroups = (haystack.match(/\d{2,}/g) ?? []).map((d) => d.trim());
  const uniqueDigits = Array.from(new Set(digitGroups)).sort((a, b) => b.length - a.length);
  for (const dig of uniqueDigits) {
    for (const p of products) {
      const ps = p.sku?.trim().toLowerCase();
      if (!ps) continue;
      const psDigits = ps.replace(/\D/g, "");
      if (ps === dig || psDigits === dig) {
        add(p, `SKU ${dig}`, 0.95);
      } else if (ps.endsWith(dig) || psDigits.endsWith(dig)) {
        const score = Math.min(0.9, 0.55 + dig.length * 0.06);
        add(p, `SKU termina em ${dig}`, score);
      }
    }
  }

  // 3) Match por nome (Jaccard)
  const target = normalize(item.product_name ?? "");
  if (target) {
    const targetTokens = new Set(target.split(" ").filter((t) => t.length > 2));
    if (targetTokens.size > 0) {
      for (const p of products) {
        const candTokens = new Set(normalize(p.name).split(" ").filter((t) => t.length > 2));
        if (candTokens.size === 0) continue;
        let inter = 0;
        targetTokens.forEach((t) => { if (candTokens.has(t)) inter++; });
        const union = new Set([...targetTokens, ...candTokens]).size;
        const score = inter / union;
        if (score >= 0.35) add(p, `Nome ~${Math.round(score * 100)}%`, 0.4 + score * 0.4);
      }
    }
  }

  // 4) Aproximação numérica — quando não há match exato/sufixo, sugerir SKUs com dígitos próximos
  //    (ex.: OCR lê "448" mas catálogo só tem "442" → distância 6, sugere como "SKU próximo")
  if (out.size === 0 && uniqueDigits.length > 0) {
    const targetNum = uniqueDigits.find((d) => d.length >= 3) ?? uniqueDigits[0];
    const targetInt = parseInt(targetNum!, 10);
    if (Number.isFinite(targetInt)) {
      const candidates: Array<{ p: CatalogProduct; dist: number; numStr: string }> = [];
      for (const p of products) {
        const psDigits = (p.sku ?? "").replace(/\D/g, "");
        if (!psDigits) continue;
        // Comparar pelos últimos N dígitos do SKU vs targetNum
        const tail = psDigits.slice(-targetNum!.length);
        const tailInt = parseInt(tail, 10);
        if (!Number.isFinite(tailInt)) continue;
        const dist = Math.abs(tailInt - targetInt);
        // Tolerância: até 20 unidades de diferença para SKUs sequenciais
        if (dist > 0 && dist <= 20) {
          candidates.push({ p, dist, numStr: tail });
        }
      }
      candidates.sort((a, b) => a.dist - b.dist);
      for (const c of candidates.slice(0, 5)) {
        // Score decresce com a distância: dist=1 → 0.7, dist=20 → 0.32
        const score = Math.max(0.3, 0.72 - c.dist * 0.02);
        add(c.p, `SKU próximo (${c.numStr}, ±${c.dist})`, score);
      }
    }
  }

  // 5) Levenshtein no nome — fallback quando Jaccard falha (typos OCR)
  if (out.size === 0 && target && target.length >= 4) {
    for (const p of products) {
      const cand = normalize(p.name);
      if (!cand) continue;
      const dist = levenshtein(target.slice(0, 40), cand.slice(0, 40));
      const maxLen = Math.max(target.length, cand.length, 1);
      const sim = 1 - dist / maxLen;
      if (sim >= 0.5) add(p, `Nome aprox. ${Math.round(sim * 100)}%`, 0.3 + sim * 0.3);
    }
  }

  return Array.from(out.values()).sort((a, b) => b.score - a.score).slice(0, 5);
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const prev = new Array(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    let curr = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const next = Math.min(prev[j] + 1, curr + 1, prev[j - 1] + cost);
      prev[j - 1] = curr;
      curr = next;
    }
    prev[b.length] = curr;
  }
  return prev[b.length];
}

interface ClientSuggestion {
  client: ClientUser;
  score: number;
  reason: string;
}

// Fuzzy match de cliente a partir do cabeçalho OCR. Devolve top-N por score.
// Score 1.0 = NIF exato; 0.9+ = nome igual; 0.6-0.9 = parcial; <0.5 descartado.
function findClientSuggestions(
  headerName: string,
  headerNif: string,
  clients: ClientUser[],
  limit = 3,
): ClientSuggestion[] {
  if (!clients.length) return [];
  const nif = headerNif.replace(/\s+/g, "");
  const nifDigits = nif.replace(/\D/g, "");
  const targetName = normalize(headerName);
  const targetTokens = new Set(targetName.split(" ").filter((t) => t.length > 2));

  const out = new Map<string, ClientSuggestion>();
  const add = (client: ClientUser, score: number, reason: string) => {
    const cur = out.get(client.id);
    if (!cur || score > cur.score) out.set(client.id, { client, score, reason });
  };

  for (const c of clients) {
    const cNif = (c.tax_id ?? "").replace(/\s+/g, "");
    const cNifDigits = cNif.replace(/\D/g, "");

    // 1) NIF exato
    if (nif && cNif && cNif === nif) { add(c, 1.0, "NIF exato"); continue; }
    // 2) NIF dígitos iguais (ignora prefixo PT)
    if (nifDigits.length >= 6 && cNifDigits === nifDigits) { add(c, 0.98, "NIF coincide"); continue; }
    // 3) NIF parcial (últimos 6+ dígitos iguais)
    if (nifDigits.length >= 6 && cNifDigits.length >= 6) {
      const tail = nifDigits.slice(-Math.min(nifDigits.length, cNifDigits.length, 9));
      if (tail.length >= 6 && cNifDigits.endsWith(tail)) {
        add(c, 0.85, `NIF parcial (…${tail.slice(-6)})`);
      }
    }

    // 4) Nome — vários níveis
    if (targetName) {
      const cName = normalize(c.name ?? "");
      if (!cName) continue;
      if (cName === targetName) { add(c, 0.95, "Nome igual"); continue; }
      // Jaccard tokens
      if (targetTokens.size > 0) {
        const cTokens = new Set(cName.split(" ").filter((t) => t.length > 2));
        if (cTokens.size > 0) {
          let inter = 0;
          targetTokens.forEach((t) => { if (cTokens.has(t)) inter++; });
          const union = new Set([...targetTokens, ...cTokens]).size;
          const jacc = inter / union;
          if (jacc >= 0.34) {
            add(c, 0.5 + jacc * 0.4, `Nome ~${Math.round(jacc * 100)}%`);
            continue;
          }
        }
      }
      // Levenshtein normalizado
      if (targetName.length >= 4 && cName.length >= 4) {
        const dist = levenshtein(targetName.slice(0, 50), cName.slice(0, 50));
        const maxLen = Math.max(targetName.length, cName.length, 1);
        const sim = 1 - dist / maxLen;
        if (sim >= 0.55) add(c, 0.4 + sim * 0.4, `Nome aprox. ${Math.round(sim * 100)}%`);
      }
    }
  }

  return Array.from(out.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function OrderNoteOCRDialog({ open, onOpenChange, onConfirm }: Props) {
  const { currentWorkspace } = useWorkspace();
  const { clients, refetch: refetchClients } = useClientUsers();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [items, setItems] = useState<ParsedItem[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [headerInfo, setHeaderInfo] = useState<Record<string, unknown> | null>(null);
  const [selectedClient, setSelectedClient] = useState<ClientUser | null>(null);
  const [clientPickerOpen, setClientPickerOpen] = useState(false);
  const [clientAutoMatched, setClientAutoMatched] = useState(false);
  const [clientSuggestions, setClientSuggestions] = useState<ClientSuggestion[]>([]);
  const [createClientOpen, setCreateClientOpen] = useState(false);
  const [newClient, setNewClient] = useState({ name: "", email: "", tax_id: "", phone: "" });
  const [creatingClient, setCreatingClient] = useState(false);

  // catálogo do workspace para auto-match
  const { data: catalog = [] } = useQuery({
    queryKey: ["order-ocr-catalog", currentWorkspace?.id],
    queryFn: async () => {
      if (!currentWorkspace?.id) return [];
      const { data, error } = await supabase
        .from("products")
        .select("id, name, sku, base_price, images, primary_image_index")
        .eq("workspace_id", currentWorkspace.id)
        .eq("status", "active")
        .limit(2000);
      if (error) throw error;
      return (data ?? []) as CatalogProduct[];
    },
    enabled: open && !!currentWorkspace?.id,
    staleTime: 60_000,
  });

  const reset = useCallback(() => {
    setPreviewUrl((url) => { if (url) URL.revokeObjectURL(url); return null; });
    setItems([]);
    setWarnings([]);
    setHeaderInfo(null);
    setSelectedClient(null);
    setClientAutoMatched(false);
    setClientSuggestions([]);
    setIsProcessing(false);
  }, []);

  const handleClose = useCallback(() => {
    reset();
    onOpenChange(false);
  }, [reset, onOpenChange]);

  // Pré-preenche o formulário "novo cliente" com o cabeçalho OCR e abre-o
  const openCreateClientForm = useCallback(() => {
    setNewClient({
      name: String(headerInfo?.["client_name"] ?? ""),
      email: "",
      tax_id: String(headerInfo?.["client_tax_id"] ?? ""),
      phone: "",
    });
    setClientPickerOpen(false);
    setCreateClientOpen(true);
  }, [headerInfo]);

  const handleCreateClient = useCallback(async () => {
    if (!currentWorkspace?.id) return;
    const name = newClient.name.trim();
    const email = newClient.email.trim();
    if (!name) { toast.error("Nome obrigatório"); return; }
    if (!email) { toast.error("Email obrigatório"); return; }
    setCreatingClient(true);
    try {
      const { data, error } = await supabase
        .from("client_users")
        .insert({
          workspace_id: currentWorkspace.id,
          name,
          email,
          tax_id: newClient.tax_id.trim() || null,
          phone: newClient.phone.trim() || null,
          status: "active",
        })
        .select("*")
        .single();
      if (error) throw error;
      await refetchClients();
      setSelectedClient(data as unknown as ClientUser);
      setClientAutoMatched(false);
      setCreateClientOpen(false);
      toast.success("Cliente criado");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao criar cliente");
    } finally {
      setCreatingClient(false);
    }
  }, [currentWorkspace?.id, newClient, refetchClients]);

  const processFile = useCallback(async (file: File) => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Ficheiro demasiado grande (máx 10MB)");
      return;
    }
    if (!file.type.startsWith("image/") && file.type !== "application/pdf") {
      toast.error("Formato não suportado. Usa JPG, PNG ou PDF.");
      return;
    }

    setIsProcessing(true);
    setItems([]);
    setWarnings([]);
    setHeaderInfo(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(file.type.startsWith("image/") ? URL.createObjectURL(file) : null);

    try {
      const { base64, mime } = await compressImage(file);
      const { data, error } = await supabase.functions.invoke("order-note-ocr-parse", {
        body: { image_base64: base64, mime, file_name: file.name },
      });
      if (error) throw error;
      if (data?.fallback || data?.error) {
        toast.error(data?.error ?? "Erro ao processar imagem");
        setIsProcessing(false);
        return;
      }

      const parsedItems: ParsedItem[] = (data.items ?? []).map((it: ParsedItem) => {
        const suggestions = findSuggestions(it, catalog);
        // converter preço c/IVA para líquido se aplicável
        let unitNet = it.unit_price_net;
        const vat = it.vat_rate ?? 23;
        if (unitNet != null && it.price_includes_vat) {
          unitNet = Math.round((unitNet / (1 + vat / 100)) * 100) / 100;
        }
        // se IA não devolveu preço mas a melhor sugestão tem preço, usar como hint
        const top = suggestions[0];
        if (unitNet == null && top?.base_price != null) {
          unitNet = Number(top.base_price);
        }
        return {
          ...it,
          unit_price_net: unitNet,
          vat_rate: it.vat_rate,
          matched_product_id: null,
          matched_image_url: null,
          matched_name: null,
          matched_sku: null,
          suggestions,
          confirmed: false,
          include: true,
        };
      });

      setItems(parsedItems);
      const header = (data.header ?? null) as Record<string, unknown> | null;
      setHeaderInfo(header);
      setWarnings(data.warnings ?? []);

      // Auto-match fuzzy do cliente: top-3 sugestões; auto-seleciona só se score >= 0.95
      if (header && clients.length > 0) {
        const headerName = String(header["client_name"] ?? "");
        const headerNif = String(header["client_tax_id"] ?? "");
        const sugg = findClientSuggestions(headerName, headerNif, clients, 3);
        setClientSuggestions(sugg);
        if (sugg.length > 0 && sugg[0]!.score >= 0.95) {
          setSelectedClient(sugg[0]!.client);
          setClientAutoMatched(true);
        } else {
          setSelectedClient(null);
          setClientAutoMatched(false);
        }
      } else {
        setClientSuggestions([]);
      }

      if (parsedItems.length === 0) {
        toast.warning("Não foi possível identificar produtos. Tenta uma foto mais nítida.");
      } else {
        toast.success(`${parsedItems.length} linha(s) detetada(s)`);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao processar");
    } finally {
      setIsProcessing(false);
    }
  }, [catalog, previewUrl, clients]);

  const updateItem = useCallback((idx: number, patch: Partial<ParsedItem>) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  }, []);

  // Quando o utilizador edita o SKU manualmente: limpa o match anterior e
  // recalcula sugestões com base no novo SKU. NÃO altera o nome — só
  // confirmSuggestion() preenche o nome do catálogo.
  const handleSkuChange = useCallback((idx: number, newSku: string) => {
    setItems((prev) => prev.map((it, i) => {
      if (i !== idx) return it;
      const probe: ParsedItem = { ...it, sku: newSku };
      const suggestions = findSuggestions(probe, catalog);
      return {
        ...it,
        sku: newSku,
        matched_product_id: null,
        matched_name: null,
        matched_sku: null,
        matched_image_url: null,
        confirmed: false,
        suggestions,
      };
    }));
  }, [catalog]);

  const removeItem = useCallback((idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  const includedCount = useMemo(() => items.filter((i) => i.include).length, [items]);

  const handleConfirm = useCallback(() => {
    const drafts: OCRLineItemDraft[] = items
      .filter((it) => it.include && it.product_name.trim() && it.quantity > 0)
      .map((it) => ({
        product_id: it.matched_product_id ?? null,
        // se o utilizador confirmou a sugestão, usa nome/sku do catálogo; senão mantém o que foi lido
        product_name: (it.matched_product_id && it.matched_name ? it.matched_name : it.product_name).trim(),
        product_sku: it.matched_product_id && it.matched_sku ? it.matched_sku : it.sku,
        product_image_url: it.matched_image_url ?? null,
        quantity: it.quantity,
        unit_price_net: Number(it.unit_price_net ?? 0),
        vat_rate: Number(it.vat_rate ?? 23),
        notes: it.notes,
      }));
    if (drafts.length === 0) {
      toast.error("Sem linhas válidas para adicionar");
      return;
    }
    if (!selectedClient) {
      toast.error("Confirma ou seleciona o cliente antes de adicionar.");
      return;
    }
    onConfirm(drafts, { clientUserId: selectedClient.id });
    handleClose();
  }, [items, onConfirm, handleClose, selectedClient]);

  const confirmSuggestion = useCallback((idx: number, s: Suggestion) => {
    setItems((prev) => prev.map((it, i) => i === idx ? {
      ...it,
      matched_product_id: s.id,
      matched_name: s.name,
      matched_sku: s.sku,
      matched_image_url: s.image_url,
      unit_price_net: it.unit_price_net ?? (s.base_price ?? null),
      confirmed: true,
    } : it));
  }, []);

  const rejectSuggestion = useCallback((idx: number) => {
    setItems((prev) => prev.map((it, i) => i === idx ? {
      ...it,
      matched_product_id: null,
      matched_name: null,
      matched_sku: null,
      matched_image_url: null,
      confirmed: false,
      // remove primeira sugestão para mostrar a próxima
      suggestions: (it.suggestions ?? []).slice(1),
    } : it));
  }, []);

  const matchedCount = items.filter((i) => i.matched_product_id).length;
  const pendingSuggestions = items.filter((i) => !i.matched_product_id && (i.suggestions?.length ?? 0) > 0).length;

  return (
    <Dialog open={open} onOpenChange={(v) => !v && handleClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ScanText className="h-5 w-5 text-primary" />
            Importar Encomenda por OCR
          </DialogTitle>
        </DialogHeader>

        {items.length === 0 && !isProcessing && (
          <div className="space-y-4">
            <Card
              className="border-dashed border-2 p-8 text-center cursor-pointer hover:bg-muted/30 transition-colors"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); }}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files?.[0];
                if (f) processFile(f);
              }}
            >
              <Upload className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
              <p className="font-medium mb-1">Arrasta a foto ou PDF da encomenda</p>
              <p className="text-sm text-muted-foreground mb-4">
                JPG, PNG ou PDF (máx 10MB) — folha manuscrita, talão ou ficheiro impresso
              </p>
              <div className="flex gap-2 justify-center">
                <Button variant="outline" size="sm">
                  <ImageIcon className="h-4 w-4 mr-1" /> Selecionar ficheiro
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    const input = document.createElement("input");
                    input.type = "file";
                    input.accept = "image/*";
                    input.capture = "environment";
                    input.onchange = (ev) => {
                      const f = (ev.target as HTMLInputElement).files?.[0];
                      if (f) processFile(f);
                    };
                    input.click();
                  }}
                >
                  <Camera className="h-4 w-4 mr-1" /> Tirar foto
                </Button>
              </div>
            </Card>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,application/pdf"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) processFile(f);
                e.target.value = "";
              }}
            />
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <Sparkles className="h-3 w-3" />
              A IA extrai produto, quantidade, preço e IVA. Reconhece também escrita manual.
            </p>
          </div>
        )}

        {isProcessing && (
          <div className="py-12 flex flex-col items-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm font-medium">A processar imagem com IA…</p>
            <p className="text-xs text-muted-foreground">Pode demorar 5-15 segundos</p>
            {previewUrl && (
              <img src={previewUrl} alt="" className="max-h-40 rounded-xs border mt-2" />
            )}
          </div>
        )}

        {items.length > 0 && !isProcessing && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="secondary" className="gap-1">
                <CheckCircle2 className="h-3 w-3" /> {items.length} linha(s) detetada(s)
              </Badge>
              {matchedCount > 0 && (
                <Badge variant="default" className="gap-1">
                  {matchedCount} confirmado(s)
                </Badge>
              )}
              {pendingSuggestions > 0 && (
                <Badge variant="secondary" className="gap-1 bg-amber-100 text-amber-900 hover:bg-amber-100">
                  {pendingSuggestions} sugestão(ões) por confirmar
                </Badge>
              )}
              {warnings.map((w, i) => (
                <Badge key={i} variant="destructive" className="gap-1">
                  <AlertTriangle className="h-3 w-3" /> {w}
                </Badge>
              ))}
              <Button
                variant="ghost"
                size="sm"
                className="ml-auto"
                onClick={reset}
              >
                Recomeçar
              </Button>
            </div>

            {(headerInfo && (headerInfo["client_name"] || headerInfo["client_tax_id"] || headerInfo["order_reference"]) && (
              <Card className="p-3 bg-muted/30">
                <p className="text-xs text-muted-foreground mb-1">Cabeçalho detetado (informativo)</p>
                <div className="text-sm space-y-0.5">
                  {(headerInfo["client_name"] && <p><span className="text-muted-foreground">Cliente:</span> {String(headerInfo["client_name"])}</p>) as ReactNode}
                  {(headerInfo["client_tax_id"] && <p><span className="text-muted-foreground">NIF:</span> {String(headerInfo["client_tax_id"])}</p>) as ReactNode}
                  {(headerInfo["order_reference"] && <p><span className="text-muted-foreground">Referência:</span> {String(headerInfo["order_reference"])}</p>) as ReactNode}
                  {(headerInfo["order_date"] && <p><span className="text-muted-foreground">Data:</span> {String(headerInfo["order_date"])}</p>) as ReactNode}
                </div>
              </Card>
            )) as ReactNode}

            {/* Seleção / confirmação de cliente — obrigatório antes de adicionar */}
            <Card className={`p-3 border ${selectedClient ? "border-emerald-300 bg-emerald-50/40" : "border-amber-300 bg-amber-50/40"}`}>
              <div className="flex items-center gap-3 flex-wrap">
                <div className="flex items-center gap-2 min-w-0">
                  <UserIcon className={`h-4 w-4 ${selectedClient ? "text-emerald-700" : "text-amber-700"}`} />
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground leading-tight">
                      {selectedClient
                        ? clientAutoMatched ? "Cliente sugerido (confirma ou troca)" : "Cliente selecionado"
                        : "Cliente por confirmar"}
                    </p>
                    {selectedClient ? (
                      <p className="text-sm font-medium truncate">
                        {selectedClient.name}
                        {selectedClient.tax_id && (
                          <span className="text-muted-foreground font-normal ml-2">NIF: {selectedClient.tax_id}</span>
                        )}
                      </p>
                    ) : (
                      <p className="text-sm text-amber-900">
                        {headerInfo?.["client_name"]
                          ? clientSuggestions.length > 0
                            ? `Sem correspondência exata para "${String(headerInfo["client_name"])}". Confirma uma sugestão abaixo ou seleciona/cria.`
                            : `Sem correspondência para "${String(headerInfo["client_name"])}". Seleciona ou cria o cliente.`
                          : "Seleciona o cliente B2B desta encomenda."}
                      </p>
                    )}
                  </div>
                </div>
                <div className="ml-auto flex items-center gap-2">
                  {selectedClient && clientAutoMatched && (
                    <Button
                      size="sm"
                      className="h-8 bg-emerald-600 hover:bg-emerald-700 text-white"
                      onClick={() => setClientAutoMatched(false)}
                    >
                      <Check className="h-4 w-4 mr-1" /> Confirmar cliente
                    </Button>
                  )}
                  <Popover open={clientPickerOpen} onOpenChange={setClientPickerOpen}>
                    <PopoverTrigger asChild>
                      <Button variant="outline" size="sm" className="h-8">
                        <Search className="h-4 w-4 mr-1" />
                        {selectedClient ? "Trocar cliente" : "Selecionar cliente"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[360px] p-0" align="end">
                      <Command>
                        <CommandInput placeholder="Pesquisar por nome, email ou NIF..." />
                        <CommandList>
                          <CommandEmpty>Nenhum cliente encontrado</CommandEmpty>
                          <CommandGroup>
                            {clients.map((c) => (
                              <CommandItem
                                key={c.id}
                                value={`${c.name} ${c.email ?? ""} ${c.tax_id ?? ""}`}
                                onSelect={() => {
                                  setSelectedClient(c);
                                  setClientAutoMatched(false);
                                  setClientPickerOpen(false);
                                }}
                              >
                                <div className="flex flex-col">
                                  <span className="font-medium">{c.name}</span>
                                  <span className="text-xs text-muted-foreground">
                                    {c.email}{c.tax_id ? ` · NIF ${c.tax_id}` : ""}
                                  </span>
                                </div>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  <Button
                    variant="default"
                    size="sm"
                    className="h-8"
                    onClick={openCreateClientForm}
                  >
                    + Novo cliente
                  </Button>
                </div>
              </div>

              {/* Top-3 sugestões fuzzy quando o auto-match exato falhou */}
              {!selectedClient && clientSuggestions.length > 0 && (
                <div className="mt-3 border-t pt-3 space-y-1.5">
                  <p className="text-[11px] font-medium text-amber-900 uppercase tracking-wide">
                    Clientes mais prováveis
                  </p>
                  {clientSuggestions.map((s) => (
                    <div
                      key={s.client.id}
                      className="flex items-center gap-2 rounded-md border border-amber-200 bg-white p-2"
                    >
                      <UserIcon className="h-4 w-4 text-amber-700 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate">{s.client.name}</p>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {s.client.email}
                          {s.client.tax_id ? ` · NIF ${s.client.tax_id}` : ""}
                          {" · "}
                          <span className="text-amber-700">{s.reason} ({Math.round(s.score * 100)}%)</span>
                        </p>
                      </div>
                      <Button
                        size="sm"
                        className="h-7 px-2 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px]"
                        onClick={() => {
                          setSelectedClient(s.client);
                          setClientAutoMatched(false);
                        }}
                      >
                        <Check className="h-3.5 w-3.5 mr-1" /> Confirmar
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              {createClientOpen && (
                <div className="mt-3 border-t pt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="sm:col-span-2 flex items-center justify-between">
                    <p className="text-xs font-medium text-muted-foreground">Criar novo cliente B2B</p>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 text-xs"
                      onClick={() => setCreateClientOpen(false)}
                    >
                      Cancelar
                    </Button>
                  </div>
                  <Input
                    value={newClient.name}
                    onChange={(e) => setNewClient((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Nome *"
                    className="h-8 text-sm"
                  />
                  <Input
                    value={newClient.email}
                    onChange={(e) => setNewClient((p) => ({ ...p, email: e.target.value }))}
                    placeholder="Email *"
                    type="email"
                    className="h-8 text-sm"
                  />
                  <Input
                    value={newClient.tax_id}
                    onChange={(e) => setNewClient((p) => ({ ...p, tax_id: e.target.value }))}
                    placeholder="NIF"
                    className="h-8 text-sm"
                  />
                  <Input
                    value={newClient.phone}
                    onChange={(e) => setNewClient((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="Telefone"
                    className="h-8 text-sm"
                  />
                  <div className="sm:col-span-2 flex justify-end">
                    <Button
                      size="sm"
                      className="h-8 bg-emerald-600 hover:bg-emerald-700 text-white"
                      onClick={handleCreateClient}
                      disabled={creatingClient}
                    >
                      {creatingClient ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Check className="h-4 w-4 mr-1" />}
                      Criar e selecionar
                    </Button>
                  </div>
                </div>
              )}
            </Card>

            <div className="border rounded-md overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-8"></TableHead>
                    <TableHead className="w-32">SKU</TableHead>
                    <TableHead>Nome</TableHead>
                    <TableHead className="w-20">Qtd</TableHead>
                    <TableHead className="w-28">Preço (líq.)</TableHead>
                    <TableHead className="w-20">IVA %</TableHead>
                    <TableHead className="w-56">Sugestão</TableHead>
                    <TableHead className="w-10"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item, idx) => {
                    const displaySku = item.matched_sku ?? item.sku ?? "";
                    const displayName = item.matched_name ?? item.product_name;
                    const isMatched = !!item.matched_product_id;
                    return (
                    <TableRow key={idx} className={item.include ? "" : "opacity-40"}>
                      <TableCell>
                        <input
                          type="checkbox"
                          checked={item.include}
                          onChange={(e) => updateItem(idx, { include: e.target.checked })}
                          className="h-4 w-4"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          value={displaySku}
                          onChange={(e) => handleSkuChange(idx, e.target.value)}
                          className="h-8 text-sm font-mono"
                          placeholder="SKU"
                        />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {isMatched && item.matched_image_url && (
                            <img src={item.matched_image_url} alt="" className="h-8 w-8 rounded-xs object-cover shrink-0" />
                          )}
                          <Input
                            value={isMatched ? (item.matched_name ?? "") : item.product_name}
                            onChange={(e) => {
                              if (isMatched) return; // bloqueado quando confirmado
                              updateItem(idx, { product_name: e.target.value });
                            }}
                            readOnly={isMatched}
                            title={isMatched ? "Nome do catálogo (bloqueado). Edita o SKU ou rejeita a sugestão para alterar." : undefined}
                            className={`h-8 text-sm ${isMatched ? "border-emerald-300 bg-emerald-50/60 text-emerald-900 cursor-not-allowed" : ""}`}
                          />
                        </div>
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          min={1}
                          value={item.quantity}
                          onChange={(e) => updateItem(idx, { quantity: Math.max(1, Number(e.target.value)) })}
                          className="h-8 text-sm w-16"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          min={0}
                          step={0.01}
                          value={item.unit_price_net ?? ""}
                          onChange={(e) => updateItem(idx, { unit_price_net: e.target.value === "" ? null : Math.max(0, Number(e.target.value)) })}
                          className="h-8 text-sm w-24"
                          placeholder="0.00"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          value={item.vat_rate ?? 23}
                          onChange={(e) => updateItem(idx, { vat_rate: Math.max(0, Math.min(100, Number(e.target.value))) })}
                          className="h-8 text-sm w-16"
                        />
                      </TableCell>
                      <TableCell>
                        {isMatched ? (
                          <Badge variant="outline" className="text-[10px] border-emerald-300 text-emerald-700 bg-emerald-50">
                            <CheckCircle2 className="h-3 w-3 mr-1" /> Confirmado
                          </Badge>
                        ) : (item.suggestions && item.suggestions.length > 0) ? (
                          <div className="flex flex-col gap-1.5 rounded-md border border-amber-200 bg-amber-50 p-1.5">
                            <div className="flex items-center gap-1.5">
                              {item.suggestions[0]!.image_url && (
                                <img src={item.suggestions[0]!.image_url} alt="" className="h-7 w-7 rounded-xs object-cover shrink-0" />
                              )}
                              <div className="min-w-0 flex-1">
                                <p className="text-[11px] font-medium truncate text-amber-900" title={item.suggestions[0]!.name}>
                                  {item.suggestions[0]!.name}
                                </p>
                                <p className="text-[10px] text-amber-700 truncate">
                                  {item.suggestions[0]!.sku ? `${item.suggestions[0]!.sku} · ` : ""}{item.suggestions[0]!.reason}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1">
                              <Button
                                size="sm"
                                className="h-7 px-2 flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px]"
                                title="Preencher SKU e Nome do catálogo"
                                onClick={() => confirmSuggestion(idx, item.suggestions![0] as never)}
                              >
                                <Check className="h-3.5 w-3.5 mr-1" /> Confirmar SKU
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                title="Rejeitar e ver próxima"
                                onClick={() => rejectSuggestion(idx)}
                              >
                                <XIcon className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <Badge variant="outline" className="text-[10px]">Manual</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => removeItem(idx)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {previewUrl && (
              <details className="text-xs">
                <summary className="cursor-pointer text-muted-foreground">Ver imagem original</summary>
                <img src={previewUrl} alt="" className="mt-2 max-h-64 rounded-xs border" />
              </details>
            )}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>Cancelar</Button>
          <Button
            onClick={handleConfirm}
            disabled={isProcessing || includedCount === 0 || !selectedClient}
            title={!selectedClient ? "Confirma ou seleciona o cliente primeiro" : undefined}
          >
            Adicionar {includedCount > 0 ? `${includedCount} linha(s)` : ""}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
