import { BuiltFor } from "@/components/marketing/built-for";
import { Faq } from "@/components/marketing/faq";
import { Features } from "@/components/marketing/features";
import { FinalCta } from "@/components/marketing/final-cta";
import { Footer } from "@/components/marketing/footer";
import { Hero } from "@/components/marketing/hero";
import { HowItWorks } from "@/components/marketing/how-it-works";
import { Marquee } from "@/components/marketing/marquee";
import { Navbar } from "@/components/marketing/navbar";
import { SimilarityReview } from "@/components/marketing/similarity-review";
import { PlatformStats } from "@/components/marketing/stats-section";
import { TechStrip } from "@/components/marketing/tech-strip";

export default function MarketingPage() {
  return (
    <div className="flex flex-1 flex-col overflow-clip bg-mist text-ink">
      <Navbar />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        <Hero />
        <Marquee />
        <TechStrip />
        <PlatformStats />
        <Features />
        <HowItWorks />
        <BuiltFor />
        <SimilarityReview />
        <Faq />
      </main>
      <div className="cta-aurora relative overflow-hidden text-white">
        <FinalCta />
        <Footer />
      </div>
    </div>
  );
}
