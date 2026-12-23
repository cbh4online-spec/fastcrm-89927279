// Esquemas partilhados das operações que a app móvel chama. Só tipos JSON; nada de módulos de servidor aqui.
import { z } from "zod/v4";

export const MobileWorkspace = z.object({
  id: z.uuid(),
  name: z.string(),
  role: z.string(),
});

export const MobileTaskDue = z.enum(["overdue", "today", "tomorrow", "week", "later", "none"]);

export const MobileTask = z.object({
  id: z.uuid(),
  title: z.string(),
  dueAt: z.iso.datetime({ offset: true }).nullable(),
  // Grupo de prazo calculado no servidor pelas regras únicas de src/lib/tasks/taskDue.ts (Europe/Lisbon).
  due: MobileTaskDue,
  // "HH:mm" em Lisboa quando a tarefa tem hora; null para dia inteiro.
  timeLabel: z.string().nullable(),
  priority: z.string().nullable(),
  relatedType: z.string().nullable(),
});

export const MobileLead = z.object({
  id: z.uuid(),
  name: z.string(),
  companyName: z.string().nullable(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  status: z.string().nullable(),
  source: z.string().nullable(),
  isNew: z.boolean(),
  createdAt: z.iso.datetime({ offset: true }),
});

export const WorkspaceInput = z.object({ workspaceId: z.uuid() });
