import { createFileRoute } from "@tanstack/react-router";
import { EmptyPage } from "@/lib/ssr-page-stub";
import authHero from "@/assets/auth-hero.webp";
import SignupPage from "@/pages/Signup";

// Importada diretamente (e não com lazy) para o HTML já pedir o código da página ao browser.
// No servidor fica a página vazia, para o código dela não entrar nessa parte.
const Signup = import.meta.env.SSR ? EmptyPage : SignupPage;

function RouteComponent() {
  return (
    <Signup />
  );
}

export const Route = createFileRoute("/_crm/signup/")({
  // A imagem é o maior elemento da página: começa a chegar antes do JavaScript.
  head: () => ({
    links: [
      { rel: "preload", as: "image", href: authHero, fetchPriority: "high" },
    ],
  }),
  component: RouteComponent,
});
