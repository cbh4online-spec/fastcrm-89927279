import { useLocation, Link } from "@/lib/router-compat";
import { useEffect } from "react";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";
import { LayoutDashboard, Home, ArrowLeft } from "lucide-react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.warn("404:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted">
      <Helmet>
        <title>Página não encontrada | FastCRM</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <div className="text-center max-w-md px-4">
        <h1 className="mb-4 text-6xl font-bold text-primary">404</h1>
        <p className="mb-2 text-xl font-medium">Página não encontrada</p>
        <p className="mb-6 text-muted-foreground">
          A rota <code className="bg-muted-foreground/10 px-2 py-1 rounded-xs text-sm">{location.pathname}</code> não existe.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button asChild variant="default">
            <Link to="/" className="gap-2">
              <Home className="h-4 w-4" />
              Página Inicial
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/dashboard" className="gap-2">
              <LayoutDashboard className="h-4 w-4" />
              Já tenho conta
            </Link>
          </Button>
        </div>
        <Button 
          variant="ghost" 
          className="mt-4 text-muted-foreground"
          onClick={() => window.history.back()}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Voltar
        </Button>
      </div>
    </div>
  );
};

export default NotFound;
