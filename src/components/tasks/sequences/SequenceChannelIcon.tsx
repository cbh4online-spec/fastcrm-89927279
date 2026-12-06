import { ListTodo, Mail, MessageCircle, MoreHorizontal, Phone } from "lucide-react";
import type { SequenceChannel } from "@/lib/tasks/taskSequenceEditor";

export const SEQUENCE_CHANNEL_LABELS: Record<SequenceChannel, string> = { whatsapp: "WhatsApp", email: "Email", call: "Chamada", task: "Tarefa", other: "Outro" };
export function SequenceChannelIcon({ channel }: { channel: string }) {
  const Icon = channel === "whatsapp" ? MessageCircle : channel === "email" ? Mail : channel === "call" ? Phone : channel === "task" ? ListTodo : MoreHorizontal;
  return <Icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-label={SEQUENCE_CHANNEL_LABELS[channel as SequenceChannel] ?? "Outro"} />;
}