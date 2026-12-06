import * as React from 'npm:react@18.3.1'
import {
  Body, Container, Head, Heading, Html, Preview, Text, Button, Section, Hr,
} from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

interface DigestTask {
  title: string
  overdue?: boolean
  time?: string | null
}

interface TaskDigestProps {
  workspaceName?: string
  todayCount?: number
  overdueCount?: number
  tasks?: DigestTask[]
  tasksUrl?: string
  settingsUrl?: string
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

function summary(today = 0, overdue = 0): string {
  const parts: string[] = []
  if (today) parts.push(`${plural(today, 'tarefa', 'tarefas')} para hoje`)
  if (overdue) parts.push(plural(overdue, 'atrasada', 'atrasadas'))
  return parts.join(' · ')
}

const TaskDigestEmail = ({
  workspaceName = 'FastCRM',
  todayCount = 0,
  overdueCount = 0,
  tasks = [],
  tasksUrl = 'https://fastcrm.metodopare.ai/dashboard/tasks',
  settingsUrl = 'https://fastcrm.metodopare.ai/settings/notifications',
}: TaskDigestProps) => (
  <Html lang="pt" dir="ltr">
    <Head />
    <Preview>{summary(todayCount, overdueCount)}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Section style={header}>
          <Heading style={h1}>Tarefas de hoje</Heading>
          <Text style={headerSub}>{workspaceName} · {summary(todayCount, overdueCount)}</Text>
        </Section>
        <Section style={content}>
          {tasks.map((t, i) => (
            <Text key={i} style={t.overdue ? rowOverdue : row}>
              {t.overdue ? 'Atrasada · ' : t.time ? `${t.time} · ` : 'Hoje · '}
              {t.title}
            </Text>
          ))}
          {todayCount + overdueCount > tasks.length && (
            <Text style={more}>e mais {todayCount + overdueCount - tasks.length}.</Text>
          )}
          <Section style={{ textAlign: 'center' as const, marginTop: '24px' }}>
            <Button style={viewBtn} href={tasksUrl}>Abrir as tarefas</Button>
          </Section>
          <Hr style={hr} />
          <Text style={footer}>
            Recebe este resumo porque tem tarefas para hoje no FastCRM. Pode desligar os emails em
            Definições → Notificações: {settingsUrl}
          </Text>
        </Section>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: TaskDigestEmail,
  subject: (data: Record<string, any>) => `Tarefas de hoje: ${summary(data.todayCount, data.overdueCount) || 'resumo'}`,
  displayName: 'Resumo diário de tarefas',
  previewData: {
    workspaceName: 'Simples e Divertido',
    todayCount: 3,
    overdueCount: 1,
    tasks: [
      { title: 'Voltar a tentar contacto: Anilta', overdue: true },
      { title: 'Ligar à Clínica Sorriso', time: '10:00' },
      { title: 'Enviar proposta myMIA GS', time: '15:30' },
      { title: 'Rever pipeline da semana' },
    ],
  },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif" }
const container = { maxWidth: '600px', margin: '0 auto' }
const header = { backgroundColor: '#0f172a', padding: '28px 40px 18px', borderRadius: '12px 12px 0 0' }
const h1 = { margin: '0', color: '#ffffff', fontSize: '22px', fontWeight: '700' as const }
const headerSub = { margin: '6px 0 0', color: 'rgba(255,255,255,0.85)', fontSize: '15px' }
const content = { padding: '24px 40px 32px' }
const row = { fontSize: '15px', color: '#18181b', margin: '0', padding: '10px 0', borderBottom: '1px solid #f4f4f5' }
const rowOverdue = { ...row, color: '#b91c1c' }
const more = { fontSize: '14px', color: '#71717a', margin: '12px 0 0' }
const viewBtn = { display: 'inline-block', padding: '12px 32px', backgroundColor: '#1d4ed8', color: '#ffffff', textDecoration: 'none', fontSize: '15px', fontWeight: '600' as const, borderRadius: '8px' }
const hr = { borderColor: '#e4e4e7', margin: '24px 0' }
const footer = { fontSize: '12px', color: '#a1a1aa', lineHeight: '1.5' }
