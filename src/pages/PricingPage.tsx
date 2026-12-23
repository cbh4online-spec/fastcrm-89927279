import { Helmet } from "react-helmet-async";
import { LandingStickyHeader } from "@/components/landing-fastcrm/LandingStickyHeader";
import { LandingPricingSection } from "@/components/landing-fastcrm/LandingPricingSection";
import { LandingFinalCTA } from "@/components/landing-fastcrm/LandingFinalCTA";
import { LandingFAQSection } from "@/components/landing-fastcrm/LandingFAQSection";
import { LandingFooter } from "@/components/landing-fastcrm/LandingFooter";
import { useEffect } from "react";

export default function PricingPage() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <>
      <Helmet>
        <title>Preços e planos | FastCRM</title>
        <meta
          name="description"
          content="Compare os planos do FastCRM, o CRM com WhatsApp, faturação e inteligência artificial para equipas de vendas em Portugal."
        />
        <meta property="og:title" content="Preços e planos do FastCRM" />
        <meta
          property="og:description"
          content="Compare os planos do FastCRM, o CRM com WhatsApp, faturação e IA para equipas de vendas."
        />
        <meta property="og:type" content="website" />
        <link rel="canonical" href="https://fastcrm.metodopare.ai/precos" />
      </Helmet>

      <div className="min-h-screen bg-[hsl(222,47%,4%)] text-[hsl(210,40%,98%)] overflow-x-hidden">
        <LandingStickyHeader />
        <main className="pt-20">
          <h1 className="sr-only">Preços e planos do FastCRM</h1>
          <LandingPricingSection />
          <LandingFAQSection />
          <LandingFinalCTA />
        </main>
        <LandingFooter />
      </div>
    </>
  );
}
