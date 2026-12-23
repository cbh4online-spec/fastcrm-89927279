import { useState } from "react";
import { Plus, Mail, Trash2, Copy, GripVertical, ExternalLink, Settings, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import {
  useFunnelSteps, useFunnel, useCreateFunnelStep, useDeleteFunnelStep, useUpdateFunnelStep
} from "@/hooks/useFunnels";
import { useFunnelVariations, useCreateVariation, useDeleteVariation, useUpdateVariation } from "@/hooks/useFunnelVariations";
import { cn } from "@/lib/utils";
import { FunnelStepEditor } from "../FunnelStepEditor";

const STEP_TYPE_ICONS: Record<string, string> = {
  page: "🏠",
  optin: "📋",
  checkout: "💳",
  thankyou: "✅",
  upsell: "🚀",
  testimonials: "⭐",
  video: "🎬",
  downsell: "📉",
  order_bump: "🎁",
  squeeze: "🔒",
  webinar: "🎥",
  sales_letter: "📝",
  application: "📄",
  booking: "📅",
  bridge: "🌉",
  countdown: "⏰",
  tripwire: "⚡",
  membership: "🔑",
  custom: "🧩",
};

const STEP_TYPE_COLORS: Record<string, string> = {
  page: "border-l-emerald-500",
  optin: "border-l-blue-500",
  checkout: "border-l-amber-500",
  thankyou: "border-l-violet-500",
  testimonials: "border-l-yellow-500",
  video: "border-l-rose-500",
  upsell: "border-l-rose-500",
  downsell: "border-l-orange-500",
  order_bump: "border-l-pink-500",
  squeeze: "border-l-indigo-500",
  webinar: "border-l-cyan-500",
  sales_letter: "border-l-teal-500",
  application: "border-l-slate-500",
  booking: "border-l-sky-500",
  bridge: "border-l-lime-500",
  countdown: "border-l-red-500",
  tripwire: "border-l-yellow-600",
  membership: "border-l-purple-500",
  custom: "border-l-gray-500",
};

const STEP_TYPE_GROUPS = [
  {
    label: "Captura",
    types: [
      { value: "optin", label: "Opt-in" },
      { value: "squeeze", label: "Squeeze Page" },
      { value: "application", label: "Aplicação / Candidatura" },
      { value: "booking", label: "Agendamento" },
    ],
  },
  {
    label: "Venda",
    types: [
      { value: "checkout", label: "Checkout" },
      { value: "order_bump", label: "Order Bump" },
      { value: "upsell", label: "Upsell" },
      { value: "downsell", label: "Downsell" },
      { value: "tripwire", label: "Tripwire" },
      { value: "sales_letter", label: "Sales Letter" },
    ],
  },
  {
    label: "Conteúdo",
    types: [
      { value: "page", label: "Página" },
      { value: "video", label: "Vídeo" },
      { value: "testimonials", label: "Testemunhos" },
      { value: "webinar", label: "Webinar" },
      { value: "bridge", label: "Bridge / Pré-sell" },
      { value: "countdown", label: "Countdown / Escassez" },
    ],
  },
  {
    label: "Outros",
    types: [
      { value: "membership", label: "Membership" },
      { value: "thankyou", label: "Thank You" },
      { value: "custom", label: "Custom" },
    ],
  },
];

interface FunnelStepsTabProps {
  funnelId: string;
}

export function FunnelStepsTab({ funnelId }: FunnelStepsTabProps) {
  const { data: funnel } = useFunnel(funnelId);
  const { data: steps = [] } = useFunnelSteps(funnelId);
  const createStep = useCreateFunnelStep();
  const deleteStep = useDeleteFunnelStep();
  const updateStep = useUpdateFunnelStep();

  const [selectedStepId, setSelectedStepId] = useState<string | null>(null);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [newStepName, setNewStepName] = useState("");
  const [newStepType, setNewStepType] = useState("page");
  const [stepSubTab, setStepSubTab] = useState("overview");

  // Variation state
  const [variationDialogOpen, setVariationDialogOpen] = useState(false);
  const [variationName, setVariationName] = useState("");

  const selectedStep = steps.find((s) => s.id === selectedStepId) || null;
  const { data: variations = [] } = useFunnelVariations(selectedStep?.id ?? null);
  const createVariation = useCreateVariation();
  const deleteVariation = useDeleteVariation();
  const updateVariation = useUpdateVariation();

  const handleAddStep = async () => {
    if (!newStepName) return;
    await createStep.mutateAsync({
      funnel_id: funnelId,
      name: newStepName,
      step_type: newStepType,
      sort_order: steps.length,
    });
    setAddDialogOpen(false);
    setNewStepName("");
    setNewStepType("page");
  };

  const handleDeleteStep = async (stepId: string) => {
    if (confirm("Tens a certeza que queres eliminar este step?")) {
      await deleteStep.mutateAsync({ id: stepId, funnelId });
      if (selectedStepId === stepId) setSelectedStepId(null);
    }
  };

  const handleCreateVariation = async () => {
    if (!variationName || !selectedStep) return;
    await createVariation.mutateAsync({
      step_id: selectedStep.id,
      name: variationName,
      traffic_percentage: 50,
    });
    setVariationDialogOpen(false);
    setVariationName("");
  };

  // On mobile: show list OR editor (not both)
  const showList = !selectedStepId;
  const showEditor = !!selectedStepId;

  return (
    <div className="flex flex-col md:flex-row gap-6 min-h-[500px]">
      {/* Sidebar - Steps list */}
      <div className={cn(
        "space-y-3 shrink-0 w-full md:w-72",
        showEditor ? "hidden md:block" : "block"
      )}>
        <div className="flex items-center gap-2 mb-2">
          <span className="text-emerald-500">✅</span>
          <h3 className="font-semibold text-sm">Funnel Steps</h3>
        </div>

        <div className="space-y-1">
          {steps.map((step, index) => (
            <div key={step.id}>
              <div
                className={cn(
                  "flex items-center gap-2 p-3 rounded-lg border-l-4 cursor-pointer transition-all hover:bg-muted/50",
                  STEP_TYPE_COLORS[step.step_type] || "border-l-gray-400",
                  selectedStep?.id === step.id && "bg-muted ring-1 ring-primary/20"
                )}
                onClick={() => setSelectedStepId(step.id)}
              >
                <GripVertical className="h-3 w-3 text-muted-foreground shrink-0" />
                <span className="text-base shrink-0">{STEP_TYPE_ICONS[step.step_type] || "📄"}</span>
                <span className="text-sm font-medium truncate">{step.name}</span>
                <Badge variant="outline" className="text-xs ml-auto shrink-0 hidden sm:flex">
                  {step.step_type}
                </Badge>
              </div>
              {index < steps.length - 1 && (
                <div className="flex justify-center py-1">
                  <div className="w-0.5 h-4 bg-emerald-400 rounded-full" />
                </div>
              )}
            </div>
          ))}
        </div>

        {steps.length === 0 && (
          <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground border-2 border-dashed rounded-lg">
            <span className="text-3xl mb-2">🚀</span>
            <p className="text-sm font-medium">Sem steps ainda</p>
            <p className="text-xs">Adiciona o primeiro step ao teu funil</p>
          </div>
        )}

        <Button
          className="w-full"
          onClick={() => setAddDialogOpen(true)}
        >
          <Plus className="h-4 w-4 mr-2" />
          Adicionar Step
        </Button>
      </div>

      {/* Main content area */}
      {showEditor && selectedStep ? (
        <div className="flex-1 space-y-4">
          {/* Back button on mobile */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                className="md:hidden"
                onClick={() => setSelectedStepId(null)}
              >
                <ArrowLeft className="h-4 w-4 mr-1" />
                Steps
              </Button>
              <h3 className="text-lg font-semibold">{selectedStep.name}</h3>
            </div>
            <Tabs value={stepSubTab} onValueChange={setStepSubTab}>
              <TabsList className="h-8">
                <TabsTrigger value="overview" className="text-xs">Overview</TabsTrigger>
                <TabsTrigger value="editor" className="text-xs">Editor</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {stepSubTab === "overview" ? (
            <div className="space-y-4">
              <Card className="p-4 md:p-6">
                <div className="flex flex-col sm:flex-row gap-6">
                  {/* Control */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">CONTROL</Badge>
                      {variations.length > 0 && (
                        <span className="text-xs text-muted-foreground">
                          {100 - variations.reduce((sum, v) => sum + v.traffic_percentage, 0)}% tráfego
                        </span>
                      )}
                    </div>
                    {/* Enhanced step preview */}
                    <div className={cn(
                      "w-full sm:w-48 h-48 sm:h-64 border-2 rounded-lg flex flex-col items-center justify-center gap-2",
                      "bg-gradient-to-br from-muted/50 to-muted/20"
                    )}>
                      <span className="text-4xl">{STEP_TYPE_ICONS[selectedStep.step_type] || "📄"}</span>
                      <span className="text-sm font-medium text-muted-foreground capitalize">{selectedStep.step_type}</span>
                      <Badge variant="secondary" className="text-xs">{selectedStep.name}</Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button size="sm" onClick={() => setStepSubTab("editor")}>Editar</Button>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => funnel && window.open(`/funnel/${funnel.slug}?preview=true&step=${steps.indexOf(selectedStep)}`, "_blank")}
                      >
                        <ExternalLink className="h-3 w-3" />
                      </Button>
                      <Button variant="outline" size="icon" className="h-8 w-8">
                        <Settings className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>

                  {/* Split test area */}
                  {variations.length === 0 ? (
                    <>
                      <div className="flex-1 flex items-center justify-center">
                        <div className="text-center space-y-3">
                          <div className="w-20 h-20 mx-auto bg-muted rounded-full flex items-center justify-center">
                            <span className="text-2xl">🔀</span>
                          </div>
                          <h4 className="font-medium">Start Split Test</h4>
                          <p className="text-sm text-muted-foreground max-w-xs">
                            Optimiza a geração de leads e vendas com testes A/B.
                          </p>
                        </div>
                      </div>
                      <div className="space-y-3">
                        <Badge variant="outline" className="text-xs">VARIATION</Badge>
                        <div className="w-full sm:w-48 h-32 sm:h-64 border-2 border-dashed rounded-lg flex items-center justify-center">
                          <Button variant="link" size="sm" onClick={() => setVariationDialogOpen(true)}>
                            <Plus className="h-3 w-3 mr-1" />
                            Criar variação
                          </Button>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="flex-1 space-y-4">
                      {variations.map((v) => (
                        <Card key={v.id} className="p-4">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                              <Badge variant="secondary" className="text-xs">{v.name}</Badge>
                              {v.conversion_rate !== null && (
                                <Badge variant="outline" className="text-xs">
                                  {v.conversion_rate}% conv.
                                </Badge>
                              )}
                            </div>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => deleteVariation.mutate({ id: v.id, stepId: selectedStep.id })}
                            >
                              <Trash2 className="h-3 w-3 text-destructive" />
                            </Button>
                          </div>
                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                              <span>Tráfego</span>
                              <span>{v.traffic_percentage}%</span>
                            </div>
                            <Slider
                              value={[v.traffic_percentage]}
                              min={5}
                              max={95}
                              step={5}
                              onValueChange={([val]) =>
                                updateVariation.mutate({ id: v.id, traffic_percentage: val } as never)
                              }
                            />
                          </div>
                        </Card>
                      ))}
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full"
                        onClick={() => setVariationDialogOpen(true)}
                      >
                        <Plus className="h-3 w-3 mr-1" />
                        Adicionar Variação
                      </Button>
                    </div>
                  )}
                </div>
              </Card>

              {/* Actions */}
              <div className="flex items-center justify-end gap-2">
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => handleDeleteStep(selectedStep.id)}
                >
                  <Trash2 className="h-3 w-3 mr-1" />
                  Eliminar Step
                </Button>
                <Button variant="outline" size="sm">
                  <Copy className="h-3 w-3 mr-1" />
                  Clonar Step
                </Button>
              </div>
            </div>
          ) : (
            <FunnelStepEditor step={selectedStep} funnelName={funnel?.name} funnelType={funnel?.type} />
          )}
        </div>
      ) : (
        <div className="hidden md:flex flex-1 items-center justify-center text-muted-foreground">
          <div className="text-center space-y-2">
            <span className="text-4xl">👈</span>
            <p className="font-medium">Seleciona um step para editar</p>
          </div>
        </div>
      )}

      {/* Add Step Dialog */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adicionar Step</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Nome</Label>
              <Input value={newStepName} onChange={(e) => setNewStepName(e.target.value)} placeholder="Ex: Checkout" />
            </div>
            <div>
              <Label>Tipo</Label>
              <Select value={newStepType} onValueChange={setNewStepType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent className="max-h-80">
                  {STEP_TYPE_GROUPS.map((group) => (
                    <div key={group.label}>
                      <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        {group.label}
                      </div>
                      {group.types.map((t) => (
                        <SelectItem key={t.value} value={t.value}>
                          {STEP_TYPE_ICONS[t.value] || "📄"} {t.label}
                        </SelectItem>
                      ))}
                    </div>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleAddStep} disabled={!newStepName}>Adicionar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Variation Dialog */}
      <Dialog open={variationDialogOpen} onOpenChange={setVariationDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Criar Variação A/B</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Nome da Variação</Label>
              <Input
                value={variationName}
                onChange={(e) => setVariationName(e.target.value)}
                placeholder="Ex: Variação B"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setVariationDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleCreateVariation} disabled={!variationName || createVariation.isPending}>
              Criar Variação
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
