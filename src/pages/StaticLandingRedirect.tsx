import { useEffect } from "react";

/**
 * A landing «A quem ligar hoje?» é um ficheiro estático em public/a-quem-ligar/index.html.
 *
 * Na página inicial (/) o ficheiro é mostrado no próprio endereço: carrega-se o HTML
 * e substitui-se o documento, para o visitante ver fastcrm.metodopare.ai e não
 * /a-quem-ligar/index.html. Query string (UTM) e hash mantêm-se.
 * Em /a-quem-ligar volta-se para / (endereço único da landing).
 * Se o ficheiro não carregar, abre-se o ficheiro diretamente.
 */
export const STATIC_LANDING_FILE = "/a-quem-ligar/index.html";

export default function StaticLandingRedirect() {
  useEffect(() => {
    const { pathname, search, hash } = window.location;
    if (pathname !== "/") {
      window.location.replace(`/${search}${hash}`);
      return;
    }
    let cancelled = false;
    fetch(STATIC_LANDING_FILE, { credentials: "same-origin" })
      .then((res) => {
        if (!res.ok) throw new Error(`landing ${res.status}`);
        return res.text();
      })
      .then((html) => {
        if (cancelled) return;
        document.open();
        document.write(html);
        document.close();
        if (hash) {
          requestAnimationFrame(() =>
            document.getElementById(hash.slice(1))?.scrollIntoView(),
          );
        }
      })
      .catch(() => {
        if (!cancelled)
          window.location.replace(`${STATIC_LANDING_FILE}${search}${hash}`);
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return null;
}
