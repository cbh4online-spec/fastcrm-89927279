import type { PostHog } from "posthog-js";

const POSTHOG_KEY = import.meta.env.VITE_POSTHOG_KEY as string | undefined;
const POSTHOG_HOST =
  (import.meta.env.VITE_POSTHOG_HOST as string) || "https://eu.posthog.com";

type Call = (client: PostHog) => void;

let client: PostHog | undefined;
let loading = false;
/** Eventos registados enquanto a biblioteca carrega. */
let queue: Call[] = [];

function run(call: Call) {
  if (client) call(client);
  else if (loading) queue.push(call);
}

/** Só descarrega a biblioteca (mais de 100 KB) quando há uma chave configurada. */
export function initPostHog() {
  if (loading || client || !POSTHOG_KEY) return;
  loading = true;

  import("posthog-js")
    .then(({ default: library }) => {
      library.init(POSTHOG_KEY, {
        api_host: POSTHOG_HOST,
        autocapture: true,
        capture_pageview: true,
        capture_pageleave: true,
        persistence: "localStorage+cookie",
        loaded: (ph) => {
          if (import.meta.env.DEV) {
            ph.opt_out_capturing();
            console.log("[PostHog] Dev mode — capturing disabled");
          }
        },
      });
      client = library;
      queue.forEach((call) => call(library));
    })
    .catch(() => {
      // Bloqueado ou sem rede: a aplicação continua sem estatísticas.
    })
    .finally(() => {
      loading = false;
      queue = [];
    });
}

/** Sem chave configurada, não faz nada. */
export const posthog = {
  capture(event: string, properties?: Record<string, unknown>) {
    run((ph) => ph.capture(event, properties));
  },
  identify(userId: string, traits?: Record<string, unknown>) {
    run((ph) => ph.identify(userId, traits));
  },
};
