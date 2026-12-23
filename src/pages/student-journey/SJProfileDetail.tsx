import { useState, useMemo } from "react";
import { useParams, Link, useNavigate, useSearchParams } from "@/lib/router-compat";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import {
  ArrowLeft,
  Mail,
  Phone,
  Link2,
  Calendar,
  Edit,
  MoreHorizontal,
  Plus,
  MessageSquare,
  ClipboardList,
  CheckCircle2,
  Clock,
  AlertTriangle,
  GraduationCap,
  User,
  Zap,
  TrendingUp,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import {
  useProfile,
  useEnrollments,
  useTouchpoints,
  useSJTasks,
} from "@/hooks/useStudentJourney";
import { useJourneyTransitions } from "@/hooks/useJourneyTransitions";
import {
  LIFECYCLE_STAGE_CONFIG,
  DROPOUT_RISK_CONFIG,
  ENROLLMENT_STATUS_CONFIG,
  TOUCHPOINT_TYPE_CONFIG,
} from "@/types/studentJourney";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { pt } from "date-fns/locale";
import { CreateEnrollmentDialog } from "@/components/student-journey/CreateEnrollmentDialog";
import { EditEnrollmentDialog } from "@/components/student-journey/EditEnrollmentDialog";
import { CreateTouchpointDialog } from "@/components/student-journey/CreateTouchpointDialog";
import { CreateTaskDialog } from "@/components/student-journey/CreateTaskDialog";
import { ScheduleFollowUpDialog } from "@/components/student-journey/ScheduleFollowUpDialog";
import { LinkContactDialog } from "@/components/student-journey/LinkContactDialog";
import { CreateOpportunityDialog } from "@/components/student-journey/CreateOpportunityDialog";
import { SJCopilotDrawer } from "@/components/student-journey/SJCopilotDrawer";
import { NextBestActionCard, JourneyProgressCard } from "@/components/student-journey/profile";
import {
  PathTab,
  FinanceTab,
  CertificationTab,
  StudentTimeline,
} from "@/components/student-journey/profile/StudentRecordTabs";
import { AddInterestDialog } from "@/components/student-journey/AddInterestDialog";
import { ProfileMergeDialog } from "@/components/student-journey/ProfileMergeDialog";
import { ProfileProvenanceCard, ArchivedProfileBanner } from "@/components/student-journey/profile/ProfileProvenanceCard";
import { useSjRole } from "@/hooks/useSjImportAccess";
import {
  useSjFinanceAccess,
  useSjAttendance,
  useSjCertificates,
  useSjEnrollmentFinance,
} from "@/hooks/useStudentProfileRecords";
import { buildStudentTimeline } from "@/lib/studentJourney/timeline";
import { Skeleton } from "@/components/ui/skeleton";
import type { SJEnrollment } from "@/types/studentJourney";
import { Heart, Route, Wallet, Award, Activity } from "lucide-react";

const PROFILE_TABS = [
  { id: "profile", label: "Perfil", icon: User },
  { id: "interests", label: "Interesses", icon: Heart },
  { id: "enrollments", label: "Inscrições", icon: GraduationCap },
  { id: "path", label: "Percurso", icon: Route },
  { id: "finance", label: "Financeiro", icon: Wallet },
  { id: "communications", label: "Comunicações", icon: MessageSquare },
  { id: "certification", label: "Certificação", icon: Award },
  { id: "progression", label: "Progressão", icon: Activity },
] as const;

const STATUS_AXIS_LABEL = {
  admin_status: "Administrativo",
  pedagogic_status: "Pedagógico",
  financial_status: "Financeiro",
} as const;

export default function SJProfileDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: profile, isLoading } = useProfile(id);
  const { enrollments } = useEnrollments({ profileId: id });
  const { touchpoints } = useTouchpoints(id);
  const { tasks } = useSJTasks({ profileId: id });
  const { journeyProfiles } = useJourneyTransitions();

  // Find this profile's journey data
  const journeyProfile = useMemo(() => 
    journeyProfiles.find(jp => jp.profile.id === id),
    [journeyProfiles, id]
  );

  const [enrollmentDialogOpen, setEnrollmentDialogOpen] = useState(false);
  const [editEnrollmentDialogOpen, setEditEnrollmentDialogOpen] = useState(false);
  const [editingEnrollment, setEditingEnrollment] = useState<SJEnrollment | null>(null);
  const [touchpointDialogOpen, setTouchpointDialogOpen] = useState(false);
  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const [followUpDialogOpen, setFollowUpDialogOpen] = useState(false);
  const [linkContactDialogOpen, setLinkContactDialogOpen] = useState(false);
  const [opportunityDialogOpen, setOpportunityDialogOpen] = useState(false);
  const [copilotDrawerOpen, setCopilotDrawerOpen] = useState(false);
  const [selectedEnrollment, setSelectedEnrollment] = useState<SJEnrollment | null>(null);
  const [interestDialogOpen, setInterestDialogOpen] = useState(false);
  const [mergeDialogOpen, setMergeDialogOpen] = useState(false);
  const { data: canManageImport = false } = useSjRole();

  // Separadores da ficha única (o separador ativo fica no endereço)
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: financeAllowed = false } = useSjFinanceAccess();
  const enrollmentIds = useMemo(() => enrollments.map((e) => e.id), [enrollments]);
  const attendanceQuery = useSjAttendance(enrollmentIds);
  const certificatesQuery = useSjCertificates(enrollmentIds);
  const financeQuery = useSjEnrollmentFinance(enrollmentIds, financeAllowed);

  const visibleTabs = useMemo(
    () => PROFILE_TABS.filter((t) => t.id !== "finance" || financeAllowed),
    [financeAllowed],
  );
  const requestedTab = searchParams.get("tab") === "timeline" ? "communications" : searchParams.get("tab");
  const activeTab = visibleTabs.some((t) => t.id === requestedTab) ? (requestedTab as string) : "profile";
  const setTab = (value: string) => {
    const next = new URLSearchParams(searchParams);
    next.set("tab", value);
    setSearchParams(next, { replace: true });
  };

  const timelineEvents = useMemo(
    () =>
      buildStudentTimeline({
        enrollments: enrollments.map((e) => ({
          id: e.id,
          enrolled_at: e.started_at,
          created_at: e.created_at,
          courseName: e.course?.name ?? null,
        })),
        installments: financeQuery.data?.installments ?? [],
        attendance: attendanceQuery.data ?? [],
        certificates: certificatesQuery.data ?? [],
        touchpoints: touchpoints.map((t) => ({
          id: t.id,
          occurred_at: t.occurred_at,
          typeLabel: TOUCHPOINT_TYPE_CONFIG[t.touchpoint_type]?.label ?? "Contacto",
          message_preview: t.message_preview,
        })),
      }),
    [enrollments, financeQuery.data, attendanceQuery.data, certificatesQuery.data, touchpoints],
  );

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-3 gap-6">
          <Skeleton className="h-48" />
          <Skeleton className="h-48 col-span-2" />
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <p className="text-muted-foreground mb-4">Perfil não encontrado</p>
        <Button onClick={() => navigate("/dashboard/student-journey/profiles")}>
          Voltar aos Perfis
        </Button>
      </div>
    );
  }

  const stageConfig = LIFECYCLE_STAGE_CONFIG[profile.lifecycle_stage];
  const riskConfig = DROPOUT_RISK_CONFIG[profile.dropout_risk];

  const openTasks = tasks.filter((t) => t.status === "open");
  const completedTasks = tasks.filter((t) => t.status === "done");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-foreground">{profile.full_name}</h1>
            <div className="flex items-center gap-2 mt-1">
              <Badge className={cn(stageConfig.bgColor, stageConfig.color, "border-0")}>
                {stageConfig.label}
              </Badge>
              {profile.dropout_risk === "high" && (
                <Badge variant="destructive" className="gap-1">
                  <AlertTriangle className="h-3 w-3" />
                  Risco Alto
                </Badge>
              )}
              {profile.contact_id && (
                <Badge variant="outline" className="gap-1">
                  <Link2 className="h-3 w-3" />
                  Ligado ao CRM
                </Badge>
              )}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setFollowUpDialogOpen(true)}>
            <Calendar className="h-4 w-4 mr-2" />
            Follow-up
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCopilotDrawerOpen(true)}
            className="bg-gradient-to-r from-purple-500/10 to-indigo-500/10 hover:from-purple-500/20 hover:to-indigo-500/20 border-purple-500/30"
          >
            <Sparkles className="h-4 w-4 mr-2 text-purple-600" />
            SJ Copilot
          </Button>
          {canManageImport && !(profile as any).archived_at && (
            <Button variant="outline" size="sm" onClick={() => setMergeDialogOpen(true)}>
              Consolidar perfil
            </Button>
          )}
          <Button size="sm" onClick={() => setEnrollmentDialogOpen(true)}>
            <ClipboardList className="h-4 w-4 mr-2" />
            Nova Inscrição
          </Button>
        </div>
      </div>

      <ArchivedProfileBanner profile={profile as any} />
      {canManageImport && (
        <ProfileMergeDialog open={mergeDialogOpen} onOpenChange={setMergeDialogOpen}
          workspaceId={profile.workspace_id} source={{ id: profile.id, full_name: profile.full_name }} />
      )}

      {/* Next Best Action - Highlighted */}
      <NextBestActionCard 
        journeyProfile={journeyProfile}
        onScheduleFollowUp={() => setFollowUpDialogOpen(true)}
        onCreateEnrollment={() => setEnrollmentDialogOpen(true)}
        onOpenCopilot={() => setCopilotDrawerOpen(true)}
      />


      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <Tabs value={activeTab} onValueChange={setTab}>
            <div className="overflow-x-auto">
              <TabsList className="inline-flex w-max">
                {visibleTabs.map((t) => (
                  <TabsTrigger key={t.id} value={t.id} className="gap-2 whitespace-nowrap">
                    <t.icon className="h-4 w-4" aria-hidden />
                    {t.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>

            <TabsContent value="profile" className="mt-4 space-y-4">
          <ProfileProvenanceCard workspaceId={profile.workspace_id} profileId={profile.id} contactId={profile.contact_id}
            enrollments={enrollments as any} />
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <User className="h-4 w-4" />
                Identificação
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="h-16 w-16 rounded-full bg-gradient-to-br from-primary/60 to-primary flex items-center justify-center text-primary-foreground text-2xl font-medium">
                  {profile.full_name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="font-medium">{profile.full_name}</p>
                  <p className="text-sm text-muted-foreground">Score: {profile.student_score}/100</p>
                </div>
              </div>
              <div className="space-y-2 pt-2">
                {profile.email && (
                  <div className="flex items-center gap-2 text-sm">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <a href={`mailto:${profile.email}`} className="text-primary hover:underline">
                      {profile.email}
                    </a>
                  </div>
                )}
                {profile.phone && (
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <span>{profile.phone}</span>
                  </div>
                )}
              </div>
              {!profile.contact_id && (
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full mt-3"
                  onClick={() => setLinkContactDialogOpen(true)}
                >
                  <Link2 className="h-4 w-4 mr-2" />
                  Criar/Ligar Contacto CRM
                </Button>
              )}
              {profile.contact_id && (
                <div className="flex gap-2 mt-3">
                  <Link to={`/dashboard/contacts/${profile.contact_id}`} className="flex-1">
                    <Button variant="outline" size="sm" className="w-full gap-2">
                      <ExternalLink className="h-4 w-4" />
                      Ver Contacto CRM
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Estado</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Risco de Desistência</span>
                <Badge className={cn(riskConfig.bgColor, riskConfig.color, "border-0")}>
                  {riskConfig.label}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Canal Preferido</span>
                <span className="text-sm capitalize">{profile.preferred_channel}</span>
              </div>
              {profile.next_follow_up_at && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Próximo Follow-up</span>
                  <span className="text-sm">
                    {format(new Date(profile.next_follow_up_at), "dd MMM, HH:mm", { locale: pt })}
                  </span>
                </div>
              )}
            </CardContent>
          </Card>
            </TabsContent>

            <TabsContent value="interests" className="mt-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Interesses</CardTitle>
                <Button size="sm" variant="outline" onClick={() => setInterestDialogOpen(true)}>
                  <Plus className="h-4 w-4 mr-1" />
                  Gerir
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {profile.primary_interest && (
                <div className="mb-3">
                  <p className="text-xs text-muted-foreground mb-1">Principal</p>
                  <Badge variant="default">{profile.primary_interest}</Badge>
                </div>
              )}
              {profile.interests && profile.interests.length > 0 ? (
                <div className="flex flex-wrap gap-1">
                  {profile.interests.map((interest, idx) => (
                    <Badge key={idx} variant="secondary">
                      {interest}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Nenhum interesse definido</p>
              )}
            </CardContent>
          </Card>
            </TabsContent>

            <TabsContent value="enrollments" className="mt-4">
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">Inscrições em Cursos</CardTitle>
                    <Button size="sm" onClick={() => setEnrollmentDialogOpen(true)}>
                      <Plus className="h-4 w-4 mr-1" />
                      Nova
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {enrollments.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <GraduationCap className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p>Nenhuma inscrição</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {enrollments.map((enrollment) => {
                        const statusConfig = ENROLLMENT_STATUS_CONFIG[enrollment.status];
                        return (
                          <div key={enrollment.id} className="border rounded-lg p-4">
                            <div className="flex items-start justify-between">
                              <div>
                                <p className="font-medium">{enrollment.course?.name || "Curso"}</p>
                                {enrollment.cohort && (
                                  <p className="text-sm text-muted-foreground">
                                    Turma: {enrollment.cohort.name}
                                  </p>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8"
                                  onClick={() => {
                                    setEditingEnrollment(enrollment);
                                    setEditEnrollmentDialogOpen(true);
                                  }}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Badge className={cn(statusConfig.bgColor, statusConfig.color, "border-0")}>
                                  {statusConfig.label}
                                </Badge>
                              </div>
                            </div>
                            <div className="mt-2 flex flex-wrap gap-1 text-xs">
                              {(["admin_status", "pedagogic_status", "financial_status"] as const).map((k) => (
                                <Badge key={k} variant="outline" className="font-normal">
                                  {STATUS_AXIS_LABEL[k]}: {(enrollment as any)[k] ?? "—"}
                                </Badge>
                              ))}
                              {(enrollment as any).duplicate_approved && (
                                <Badge variant="outline" className="font-normal">Duplicado aprovado</Badge>
                              )}
                            </div>
                            <div className="mt-3">
                              <div className="flex items-center justify-between text-sm mb-1">
                                <span className="text-muted-foreground">Progresso</span>
                                <span className="font-medium">{enrollment.progress_percent}%</span>
                              </div>
                              <Progress value={enrollment.progress_percent} className="h-2" />
                            </div>
                            {profile.contact_id && (
                              <div className="mt-3 pt-3 border-t">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="w-full gap-2"
                                  onClick={() => {
                                    setSelectedEnrollment(enrollment);
                                    setOpportunityDialogOpen(true);
                                  }}
                                >
                                  <TrendingUp className="h-4 w-4" />
                                  Criar Oportunidade
                                </Button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="path" className="mt-4">
              <PathTab enrollments={enrollments} />
            </TabsContent>

            {financeAllowed && (
              <TabsContent value="finance" className="mt-4">
                <FinanceTab
                  enrollments={enrollments}
                  data={financeQuery.data}
                  isLoading={financeQuery.isLoading}
                  isError={financeQuery.isError}
                  allowed={financeAllowed}
                  contactId={profile.contact_id}
                />
              </TabsContent>
            )}

            <TabsContent value="communications" className="mt-4">
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">Histórico de Interações</CardTitle>
                    <Button size="sm" onClick={() => setTouchpointDialogOpen(true)}>
                      <Plus className="h-4 w-4 mr-1" />
                      Novo
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {touchpoints.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p>Nenhuma interação registada</p>
                    </div>
                  ) : (
                    <ScrollArea className="h-[400px]">
                      <div className="space-y-4">
                        {touchpoints.map((tp, idx) => {
                          const typeConfig = TOUCHPOINT_TYPE_CONFIG[tp.touchpoint_type];
                          return (
                            <div key={tp.id} className="flex gap-3">
                              <div className="flex flex-col items-center">
                                <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center">
                                  <Zap className="h-4 w-4 text-muted-foreground" />
                                </div>
                                {idx < touchpoints.length - 1 && (
                                  <div className="w-px h-full bg-border mt-2" />
                                )}
                              </div>
                              <div className="flex-1 pb-4">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <Badge variant="secondary">{typeConfig.label}</Badge>
                                    {tp.outcome && (
                                      <Badge variant="outline" className="capitalize">
                                        {tp.outcome.replace("_", " ")}
                                      </Badge>
                                    )}
                                  </div>
                                  <span className="text-xs text-muted-foreground">
                                    {format(new Date(tp.occurred_at), "dd MMM, HH:mm", { locale: pt })}
                                  </span>
                                </div>
                                {tp.message_preview && (
                                  <p className="text-sm text-muted-foreground mt-1">
                                    {tp.message_preview}
                                  </p>
                                )}
                                {tp.next_action && (
                                  <p className="text-sm text-primary mt-1">
                                    → {tp.next_action}
                                  </p>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </ScrollArea>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="certification" className="mt-4">
              <CertificationTab
                enrollments={enrollments}
                attendance={attendanceQuery.data ?? []}
                certificates={certificatesQuery.data ?? []}
                isLoading={attendanceQuery.isLoading || certificatesQuery.isLoading}
                isError={attendanceQuery.isError || certificatesQuery.isError}
              />
            </TabsContent>

            <TabsContent value="progression" className="mt-4 space-y-4">
              <JourneyProgressCard journeyProfile={journeyProfile} />
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">Tarefas</CardTitle>
                    <Button size="sm" onClick={() => setTaskDialogOpen(true)}>
                      <Plus className="h-4 w-4 mr-1" />
                      Nova
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {tasks.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <CheckCircle2 className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p>Nenhuma tarefa</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {openTasks.map((task) => (
                        <div key={task.id} className="flex items-center gap-3 p-3 border rounded-lg">
                          <div className="h-5 w-5 rounded-xs border-2 border-primary" />
                          <div className="flex-1">
                            <p className="font-medium">{task.title}</p>
                            {task.due_date && (
                              <p className="text-xs text-muted-foreground">
                                Prazo: {format(new Date(task.due_date), "dd MMM yyyy", { locale: pt })}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                      {completedTasks.length > 0 && (
                        <div className="pt-2 border-t mt-4">
                          <p className="text-xs text-muted-foreground mb-2">
                            Concluídas ({completedTasks.length})
                          </p>
                          {completedTasks.slice(0, 3).map((task) => (
                            <div key={task.id} className="flex items-center gap-3 p-2 opacity-60">
                              <CheckCircle2 className="h-5 w-5 text-green-500" />
                              <span className="text-sm line-through">{task.title}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        <aside className="min-w-0" aria-label="Linha temporal do aluno">
          <StudentTimeline events={timelineEvents} isLoading={attendanceQuery.isLoading} />
        </aside>
      </div>

      {/* Dialogs */}
      <CreateEnrollmentDialog
        open={enrollmentDialogOpen}
        onOpenChange={setEnrollmentDialogOpen}
        profileId={id}
      />
      <EditEnrollmentDialog
        open={editEnrollmentDialogOpen}
        onOpenChange={(open) => {
          setEditEnrollmentDialogOpen(open);
          if (!open) setEditingEnrollment(null);
        }}
        enrollment={editingEnrollment}
      />
      <CreateTouchpointDialog
        open={touchpointDialogOpen}
        onOpenChange={setTouchpointDialogOpen}
        profileId={id}
      />
      <CreateTaskDialog
        open={taskDialogOpen}
        onOpenChange={setTaskDialogOpen}
        profileId={id}
      />
      <ScheduleFollowUpDialog
        open={followUpDialogOpen}
        onOpenChange={setFollowUpDialogOpen}
        profileId={id || null}
      />
      {profile && (
        <LinkContactDialog
          open={linkContactDialogOpen}
          onOpenChange={setLinkContactDialogOpen}
          profile={profile}
        />
      )}
      {selectedEnrollment && (
        <CreateOpportunityDialog
          open={opportunityDialogOpen}
          onOpenChange={(open) => {
            setOpportunityDialogOpen(open);
            if (!open) setSelectedEnrollment(null);
          }}
          enrollment={selectedEnrollment}
          contactId={profile?.contact_id || undefined}
        />
      )}
      <AddInterestDialog
        open={interestDialogOpen}
        onOpenChange={setInterestDialogOpen}
        profile={profile}
      />
      <SJCopilotDrawer
        open={copilotDrawerOpen}
        onOpenChange={setCopilotDrawerOpen}
        studentId={id}
      />
    </div>
  );
}
