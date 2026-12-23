import { useEffect } from "react";

/**
 * A landing «A quem ligar hoje?» é um ficheiro estático em public/a-quem-ligar/index.html.
 * Se o alojamento servir a app em vez do ficheiro em /a-quem-ligar, este componente
 * abre o ficheiro diretamente, mantendo a query string (UTM) e o hash.
 */
export default function StaticLandingRedirect() {
  useEffect(() => {
    const { search, hash } = window.location;
    window.location.replace(`/a-quem-ligar/index.html${search}${hash}`);
  }, []);
  return null;
}
