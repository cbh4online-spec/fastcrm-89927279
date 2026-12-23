import { useEffect, ReactNode } from 'react';
import { useLocation } from "@/lib/router-compat";
import { isStoreLocation } from "@/lib/store/storeMetaPixel";
import { useConsent } from '../../hooks/useConsent';

interface GTMProviderProps {
  children: ReactNode;
  containerId?: string | undefined;
}

// Extend Window interface for tracking scripts
declare global {
  interface Window {
    dataLayer: Record<string, unknown>[];
    fbq?: ((...args: unknown[]) => void) & {
      callMethod?: ((...args: unknown[]) => void) | undefined;
      queue: unknown[];
      push: (...args: unknown[]) => void;
      loaded: boolean;
      version: string;
    };
    _fbq?: typeof window.fbq | undefined;
  }
}

export function GTMProvider({ children, containerId }: GTMProviderProps) {
  const { consent, hasConsented } = useConsent();
  const { pathname } = useLocation();
  // As lojas dos clientes não carregam as etiquetas do site do FastCRM: cada uma tem o seu pixel.
  const enabled =
    !!containerId && !isStoreLocation(window.location.hostname, pathname);

  useEffect(() => {
    if (!containerId || !enabled) return;

    // Já carregado nesta página (depois de recarregar a página tem de voltar a carregar)
    const existingScript = document.querySelector(`script[src*="googletagmanager.com/gtm.js?id=${containerId}"]`);
    if (existingScript) return;

    // Initialize dataLayer using Google's exact implementation
    (function(w: Window, d: Document, s: string, l: string, i: string) {
      (w as typeof window).dataLayer = (w as typeof window).dataLayer || [];
      (w as typeof window).dataLayer.push({
        'gtm.start': new Date().getTime(),
        event: 'gtm.js'
      });
      const f = d.getElementsByTagName(s)[0];
      const j = d.createElement(s) as HTMLScriptElement;
      const dl = l !== 'dataLayer' ? '&l=' + l : '';
      j.async = true;
      j.src = 'https://www.googletagmanager.com/gtm.js?id=' + i + dl;
      f?.parentNode?.insertBefore(j, f);
    })(window, document, 'script', 'dataLayer', containerId);

    // Push default consent state (Consent Mode v2)
    window.dataLayer.push({
      event: 'consent_default',
      analytics_storage: 'denied',
      ad_storage: 'denied',
      functionality_storage: 'granted',
      personalization_storage: 'denied',
      security_storage: 'granted',
    });

    // Add noscript fallback to body
    const noscript = document.createElement('noscript');
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.googletagmanager.com/ns.html?id=${containerId}`;
    iframe.height = '0';
    iframe.width = '0';
    iframe.style.display = 'none';
    iframe.style.visibility = 'hidden';
    noscript.appendChild(iframe);
    document.body.insertBefore(noscript, document.body.firstChild);

    return () => {
      if (noscript.parentNode) {
        document.body.removeChild(noscript);
      }
    };
  }, [containerId, enabled]);

  // Update consent when it changes
  useEffect(() => {
    if (!hasConsented) return;

    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: 'consent_update',
      analytics_storage: consent.analytics ? 'granted' : 'denied',
      ad_storage: consent.marketing ? 'granted' : 'denied',
      personalization_storage: consent.marketing ? 'granted' : 'denied',
    });
  }, [consent, hasConsented]);

  return <>{children}</>;
}

// Standalone scripts for when GTM is not used
export function initializeGA4(measurementId: string, hasConsent: boolean) {
  if (!measurementId || !hasConsent) return;

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
  document.head.appendChild(script);

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ js: new Date() });
  window.dataLayer.push({ config: measurementId, send_page_view: false });
}

export function initializeClarity(projectId: string, hasConsent: boolean) {
  if (!projectId || !hasConsent) return;

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.clarity.ms/tag/${projectId}`;
  document.head.appendChild(script);
}
