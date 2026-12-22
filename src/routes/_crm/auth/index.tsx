import { createFileRoute } from "@tanstack/react-router";
import { EmptyPage } from "@/lib/ssr-page-stub";
import authHero from "@/assets/auth-hero.webp";
import AuthPage from "@/pages/Auth";

// Importada diretamente (e não com lazy) para o HTML já pedir o código da página ao browser.
// No servidor fica a página vazia, para o código dela não entrar nessa parte.
const Auth = import.meta.env.SSR ? EmptyPage : AuthPage;

function RouteComponent() {
  return (
    <Auth />
  );
}

export const Route = createFileRoute("/_crm/auth/")({
  // A imagem é o maior elemento da página: começa a chegar antes do JavaScript.
  head: () => ({
    links: [
      { rel: "preload", as: "image", href: authHero, fetchPriority: "high" },
    ],
  }),
  component: RouteComponent,
});
