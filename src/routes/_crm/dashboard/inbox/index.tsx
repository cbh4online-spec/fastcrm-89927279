import { createFileRoute } from "@tanstack/react-router";
import { EmptyPage } from "@/lib/ssr-page-stub";
import InboxPage from "@/pages/Inbox";

// Importada diretamente (e não com lazy) para o HTML já pedir o código da página ao browser.
// No servidor fica a página vazia, para o código dela não entrar nessa parte.
const Inbox = import.meta.env.SSR ? EmptyPage : InboxPage;

function RouteComponent() {
  return (
    <Inbox />
  );
}

export const Route = createFileRoute("/_crm/dashboard/inbox/")({
  component: RouteComponent,
});
