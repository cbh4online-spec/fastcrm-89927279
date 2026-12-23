import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";

interface Integration {
  name: string;
  color: string;
  icon: React.ReactNode;
}

const integrations: Integration[] = [
  {
    name: "Stripe",
    color: "#635BFF",
    icon: (
      <svg viewBox="0 0 24 24" className="w-7 h-7" fill="currentColor">
        <path d="M13.976 9.15c-2.172-.806-3.356-1.426-3.356-2.409 0-.831.683-1.305 1.901-1.305 2.227 0 4.515.858 6.09 1.631l.89-5.494C18.252.975 15.697 0 12.165 0 9.667 0 7.589.654 6.104 1.872 4.56 3.147 3.757 4.992 3.757 7.218c0 4.039 2.467 5.76 6.476 7.219 2.585.92 3.445 1.574 3.445 2.583 0 .98-.84 1.545-2.354 1.545-1.875 0-4.965-.921-6.99-2.109l-.9 5.555C5.175 22.99 8.385 24 11.714 24c2.641 0 4.843-.624 6.328-1.813 1.664-1.305 2.525-3.236 2.525-5.732 0-4.128-2.524-5.851-6.591-7.305z" />
      </svg>
    ),
  },
  {
    name: "WhatsApp",
    color: "#25D366",
    icon: (
      <svg viewBox="0 0 24 24" className="w-7 h-7" fill="currentColor">
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
      </svg>
    ),
  },
  {
    name: "Gmail",
    color: "#EA4335",
    icon: (
      <svg viewBox="0 0 24 24" className="w-7 h-7" fill="currentColor">
        <path d="M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.64l-6.545-4.91v9.273H1.636A1.636 1.636 0 010 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L5.455 4.64 12 9.548l6.545-4.91 1.528-1.145C21.69 2.28 24 3.434 24 5.457z" />
      </svg>
    ),
  },
  {
    name: "Google Calendar",
    color: "#4285F4",
    icon: (
      <svg viewBox="0 0 24 24" className="w-7 h-7" fill="currentColor">
        <path d="M18.316 5.684H24v12.632h-5.684V5.684zM5.684 24h12.632v-5.684H5.684V24zM18.316 5.684V0H5.684v5.684h12.632zM5.684 18.316H0V5.684h5.684v12.632zM7.895 9.474h2.526v1.263H7.895V9.474zm0 2.526h2.526v1.263H7.895V12zm0 2.526h2.526v1.263H7.895v-1.263zm3.789-5.052h2.526v1.263h-2.526V9.474zm0 2.526h2.526v1.263h-2.526V12zm0 2.526h2.526v1.263h-2.526v-1.263z" />
      </svg>
    ),
  },
  {
    name: "Zoho",
    color: "#D4382C",
    icon: (
      <svg viewBox="0 0 24 24" className="w-7 h-7" fill="currentColor">
        <path d="M4.21 12.618l4.656-8.07H3.612L0 11.382l3.612 6.834h5.254l-4.656-8.07v2.472zm7.632-8.07L7.77 12.618v-2.472l4.656 8.07h5.254L21.292 12l-3.612-6.834h-5.254l4.656 8.07v-2.472l-4.656-8.07h-.543z" />
      </svg>
    ),
  },
  {
    name: "GoHighLevel",
    color: "#FF6B35",
    icon: (
      <svg viewBox="0 0 24 24" className="w-7 h-7" fill="currentColor">
        <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" strokeWidth="2" stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    name: "HubSpot",
    color: "#FF7A59",
    icon: (
      <svg viewBox="0 0 24 24" className="w-7 h-7" fill="currentColor">
        <path d="M18.164 7.93V5.084a2.198 2.198 0 001.267-1.984v-.066A2.2 2.2 0 0017.238.84h-.066a2.2 2.2 0 00-2.193 2.193v.066c0 .87.514 1.617 1.253 1.97v2.862a5.667 5.667 0 00-2.466 1.178l-6.545-5.094a2.668 2.668 0 00.087-.663 2.696 2.696 0 10-2.696 2.696c.47 0 .91-.123 1.294-.337l6.424 5.002a5.69 5.69 0 00-.873 3.024 5.721 5.721 0 00.9 3.074l-1.932 1.932a2.148 2.148 0 00-.653-.11 2.18 2.18 0 102.18 2.18c0-.234-.042-.458-.11-.668l1.9-1.9a5.713 5.713 0 003.556 1.238A5.727 5.727 0 0023.4 13.77a5.726 5.726 0 00-5.236-5.84zm-.96 8.772a2.893 2.893 0 110-5.786 2.893 2.893 0 010 5.786z" />
      </svg>
    ),
  },
  {
    name: "Instagram",
    color: "#E4405F",
    icon: (
      <svg viewBox="0 0 24 24" className="w-7 h-7" fill="currentColor">
        <path d="M12 0C8.74 0 8.333.015 7.053.072 5.775.132 4.905.333 4.14.63c-.789.306-1.459.717-2.126 1.384S.935 3.35.63 4.14C.333 4.905.131 5.775.072 7.053.012 8.333 0 8.74 0 12s.015 3.667.072 4.947c.06 1.277.261 2.148.558 2.913.306.788.717 1.459 1.384 2.126.667.666 1.336 1.079 2.126 1.384.766.296 1.636.499 2.913.558C8.333 23.988 8.74 24 12 24s3.667-.015 4.947-.072c1.277-.06 2.148-.262 2.913-.558.788-.306 1.459-.718 2.126-1.384.666-.667 1.079-1.335 1.384-2.126.296-.765.499-1.636.558-2.913.06-1.28.072-1.687.072-4.947s-.015-3.667-.072-4.947c-.06-1.277-.262-2.149-.558-2.913-.306-.789-.718-1.459-1.384-2.126C21.319 1.347 20.651.935 19.86.63c-.765-.297-1.636-.499-2.913-.558C15.667.012 15.26 0 12 0zm0 2.16c3.203 0 3.585.016 4.85.071 1.17.055 1.805.249 2.227.415.562.217.96.477 1.382.896.419.42.679.819.896 1.381.164.422.36 1.057.413 2.227.057 1.266.07 1.646.07 4.85s-.015 3.585-.074 4.85c-.061 1.17-.256 1.805-.421 2.227-.224.562-.479.96-.899 1.382-.419.419-.824.679-1.38.896-.42.164-1.065.36-2.235.413-1.274.057-1.649.07-4.859.07-3.211 0-3.586-.015-4.859-.074-1.171-.061-1.816-.256-2.236-.421-.569-.224-.96-.479-1.379-.899-.421-.419-.69-.824-.9-1.38-.165-.42-.359-1.065-.42-2.235-.045-1.26-.061-1.649-.061-4.844 0-3.196.016-3.586.061-4.861.061-1.17.255-1.814.42-2.234.21-.57.479-.96.9-1.381.419-.419.81-.689 1.379-.898.42-.166 1.051-.361 2.221-.421 1.275-.045 1.65-.06 4.859-.06l.045.03zm0 3.678a6.162 6.162 0 100 12.324 6.162 6.162 0 100-12.324zM12 16c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm7.846-10.405a1.441 1.441 0 11-2.882 0 1.441 1.441 0 012.882 0z" />
      </svg>
    ),
  },
  {
    name: "Facebook",
    color: "#1877F2",
    icon: (
      <svg viewBox="0 0 24 24" className="w-7 h-7" fill="currentColor">
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
      </svg>
    ),
  },
  {
    name: "Google Sheets",
    color: "#0F9D58",
    icon: (
      <svg viewBox="0 0 24 24" className="w-7 h-7" fill="currentColor">
        <path d="M14.727 6.727H14V0H4.91c-.905 0-1.637.732-1.637 1.636v20.728c0 .904.732 1.636 1.636 1.636h14.182c.904 0 1.636-.732 1.636-1.636V6.727h-4.91v4.91h3.273v1.636h-3.273v2.454h3.273v1.637h-3.273v2.454h3.273V21.09H6.545v-1.272h3.273v-2.454H6.545v-1.637h3.273v-2.454H6.545v-1.637h3.273V6.727h4.91zM6.545 11.636h3.273v2.455H6.545v-2.455zm0 4.091h3.273v2.454H6.545v-2.454zm7.637 2.454h-3.273v-2.454h3.273v2.454zm0-4.09h-3.273v-2.455h3.273v2.454zM14.727 0l5.455 5.455h-5.455V0z" />
      </svg>
    ),
  },
  {
    name: "Slack",
    color: "#4A154B",
    icon: (
      <svg viewBox="0 0 24 24" className="w-7 h-7" fill="currentColor">
        <path d="M5.042 15.165a2.528 2.528 0 01-2.52 2.523A2.528 2.528 0 010 15.165a2.527 2.527 0 012.522-2.52h2.52v2.52zM6.313 15.165a2.527 2.527 0 012.521-2.52 2.527 2.527 0 012.521 2.52v6.313A2.528 2.528 0 018.834 24a2.528 2.528 0 01-2.521-2.522v-6.313zM8.834 5.042a2.528 2.528 0 01-2.521-2.52A2.528 2.528 0 018.834 0a2.528 2.528 0 012.521 2.522v2.52H8.834zM8.834 6.313a2.528 2.528 0 012.521 2.521 2.528 2.528 0 01-2.521 2.521H2.522A2.528 2.528 0 010 8.834a2.528 2.528 0 012.522-2.521h6.312zM18.956 8.834a2.528 2.528 0 012.522-2.521A2.528 2.528 0 0124 8.834a2.528 2.528 0 01-2.522 2.521h-2.522V8.834zM17.688 8.834a2.528 2.528 0 01-2.523 2.521 2.527 2.527 0 01-2.52-2.521V2.522A2.527 2.527 0 0115.165 0a2.528 2.528 0 012.523 2.522v6.312zM15.165 18.956a2.528 2.528 0 012.523 2.522A2.528 2.528 0 0115.165 24a2.527 2.527 0 01-2.52-2.522v-2.522h2.52zM15.165 17.688a2.527 2.527 0 01-2.52-2.523 2.526 2.526 0 012.52-2.52h6.313A2.527 2.527 0 0124 15.165a2.528 2.528 0 01-2.522 2.523h-6.313z" />
      </svg>
    ),
  },
  {
    name: "Zapier",
    color: "#FF4A00",
    icon: (
      <svg viewBox="0 0 24 24" className="w-7 h-7" fill="currentColor">
        <path d="M15.535 8.465l-1.406 1.406 2.023 2.023H9.848l2.023-2.023-1.406-1.406L6.36 12.57l4.106 4.106 1.406-1.406-2.023-2.023h6.304l-2.023 2.023 1.406 1.406 4.106-4.106-4.106-4.106zM12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0z" />
      </svg>
    ),
  },
  {
    name: "Shopify",
    color: "#96BF48",
    icon: (
      <svg viewBox="0 0 24 24" className="w-7 h-7" fill="currentColor">
        <path d="M15.337 23.979l7.216-1.561s-2.604-17.613-2.625-17.73c-.018-.116-.114-.192-.211-.192s-1.929-.136-1.929-.136-1.275-1.274-1.439-1.411c-.045-.037-.075-.058-.121-.074l-.914 21.104zm-1.434-16.915c0-.155-.018-.344-.037-.496-.7.344-1.47.535-2.272.556 0-.192.019-.38.019-.572 0-1.392-.192-1.891-.746-2.337.555-.248 1.217-.381 1.891-.381.134 0 .267.01.4.027-.727-1.276-2.009-2.01-3.598-2.01-1.89 0-3.149 1.054-3.694 2.757a18.816 18.816 0 012.127-.152c.152 0 .152.228 0 .228a20.74 20.74 0 00-2.222.209c-.248.838-.381 1.791-.381 2.814 0 .172.005.34.014.506.647-.152 1.355-.248 2.089-.286 0 .152-.019.324-.019.496 0 .191.019.363.019.554a11.32 11.32 0 00-2.013.382c.352 2.472 1.752 3.598 3.598 3.598 1.392 0 2.471-.592 3.311-1.488-.019-.019-.037-.057-.037-.076a7.065 7.065 0 01-.449-1.329z" />
      </svg>
    ),
  },
  {
    name: "Twilio",
    color: "#F22F46",
    icon: (
      <svg viewBox="0 0 24 24" className="w-7 h-7" fill="currentColor">
        <path d="M12 0C5.381 0 0 5.381 0 12s5.381 12 12 12 12-5.381 12-12S18.619 0 12 0zm0 20.797c-4.853 0-8.797-3.944-8.797-8.797S7.147 3.203 12 3.203 20.797 7.147 20.797 12 16.853 20.797 12 20.797zm3.95-11.267a1.92 1.92 0 11-3.84 0 1.92 1.92 0 013.84 0zm0 4.94a1.92 1.92 0 11-3.84 0 1.92 1.92 0 013.84 0zm-4.94 0a1.92 1.92 0 11-3.84 0 1.92 1.92 0 013.84 0zm0-4.94a1.92 1.92 0 11-3.84 0 1.92 1.92 0 013.84 0z" />
      </svg>
    ),
  },
  {
    name: "Mailchimp",
    color: "#FFE01B",
    icon: (
      <svg viewBox="0 0 24 24" className="w-7 h-7" fill="currentColor">
        <path d="M18.806 12.95c.186-.47.293-.968.293-1.49 0-2.27-1.84-4.11-4.11-4.11-.507 0-.993.093-1.443.263A6.32 6.32 0 0012 2.34a6.32 6.32 0 00-6.32 6.32c0 .483.057.952.162 1.403a4.107 4.107 0 00-1.502-.286c-2.27 0-4.11 1.84-4.11 4.11s1.84 4.11 4.11 4.11c.684 0 1.328-.168 1.895-.465A6.32 6.32 0 0012 21.66a6.32 6.32 0 005.765-3.728 4.078 4.078 0 001.895.465c2.27 0 4.11-1.84 4.11-4.11s-1.84-4.11-4.11-4.11c-.537 0-1.048.105-1.518.296l.664-.523z" />
      </svg>
    ),
  },
  {
    name: "Calendly",
    color: "#006BFF",
    icon: (
      <svg viewBox="0 0 24 24" className="w-7 h-7" fill="currentColor">
        <path d="M19.655 14.262c0 1.41-.533 2.735-1.5 3.729a4.947 4.947 0 01-3.602 1.597H10.5V7.412h4.053c1.4 0 2.7.577 3.602 1.597a5.35 5.35 0 011.5 3.728v1.525zM14.553 4.588H7.677v14.824h6.876c1.977 0 3.839-.82 5.123-2.26a7.488 7.488 0 002.124-5.24v-1.525c-.3-4.08-3.451-5.8-7.247-5.8z" />
      </svg>
    ),
  },
];

// Active integrations (first row) vs coming soon (second row)
const activeIntegrations = integrations.slice(0, 8); // Stripe, WhatsApp, Gmail, GCal, Zoho, GoHighLevel, HubSpot, Instagram
const comingSoonIntegrations = integrations.slice(8); // Facebook, Sheets, Slack, Zapier, Shopify, Twilio, Mailchimp, Calendly

function MarqueeRow({ items, reverse = false }: { items: Integration[]; reverse?: boolean | undefined }) {
  const doubled = [...items, ...items];
  return (
    <div className="relative overflow-hidden py-3">
      <div
        className={`flex gap-6 w-max ${reverse ? "animate-marquee-reverse" : "animate-marquee"}`}
        style={{ animationDuration: "35s" }}
      >
        {doubled.map((item, i) => (
          <div
            key={`${item.name}-${i}`}
            className="group flex items-center gap-3 px-5 py-3 rounded-xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-xs transition-all duration-300 hover:border-white/20 hover:bg-white/[0.07] hover:scale-105 cursor-default select-none"
            style={{ ["--brand" as string]: item.color }}
          >
            <span className="text-white/50 transition-colors duration-300 group-hover:text-[var(--brand)]">
              {item.icon}
            </span>
            <span className="text-sm font-medium text-white/60 transition-colors duration-300 group-hover:text-white/90 whitespace-nowrap">
              {item.name}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function LandingIntegrationsSection() {
  const { t } = useTranslation("landing");

  return (
    <section className="relative py-24 overflow-hidden">
      {/* Subtle gradient bg */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[hsl(222,47%,6%)] to-transparent" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.6 }}
          className="text-center mb-14"
        >
          <span className="inline-block px-4 py-1.5 rounded-full text-xs font-bold tracking-[0.2em] uppercase bg-white/[0.06] border border-white/[0.1] text-white/70 mb-6">
            {t("integrations.badge")}
          </span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight text-white mb-4">
            {t("integrations.title")}
          </h2>
          <p className="text-lg text-white/50 max-w-2xl mx-auto">
            {t("integrations.subtitle")}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400/70 mb-2 text-center">Integrações Ativas</p>
          <MarqueeRow items={activeIntegrations} />
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-400/50 mt-4 mb-2 text-center">Em breve</p>
          <MarqueeRow items={comingSoonIntegrations} reverse />
        </motion.div>
      </div>

      {/* CSS for marquee */}
      <style>{`
        @keyframes marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        @keyframes marquee-reverse {
          0% { transform: translateX(-50%); }
          100% { transform: translateX(0); }
        }
        .animate-marquee {
          animation: marquee linear infinite;
        }
        .animate-marquee-reverse {
          animation: marquee-reverse linear infinite;
        }
      `}</style>
    </section>
  );
}
