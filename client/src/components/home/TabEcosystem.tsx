import { Link } from "wouter";
import { ArrowRight } from "lucide-react";
import { ECOSYSTEMS } from "@/data/homeData";
import { useTranslation } from "@/lib/useTranslation";
export default function TabEcosystem() {
  const { t } = useTranslation();
  return (
    <section className="home-section bg-white py-16 lg:py-24">
      <div className="home-content max-w-7xl mx-auto px-6 sm:px-8">
        {/* Header */}
        <div className={"mb-5 lg:mb-6"}>
          {false}
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
            <h2 className="home-section-title font-black text-2xl md:text-3xl lg:text-[38px] text-[#001f4d] tracking-tight leading-[1.05] max-w-xl">
              {false}
              {t("home.ecosystem.headlineLine2")}
            </h2>
            {false}
          </div>
          {false}
        </div>

        {/* 2×3 grid — 6 industries, clean 16:9 cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 lg:gap-4">
          {ECOSYSTEMS.map(eco => {
            const industry = t(`home.ecosystem.items.${eco.key}.industry`);
            return (
              <Link key={eco.key} href={eco.href} asChild>
                <a className="relative overflow-hidden block group aspect-video rounded-none">
                  {/* Photo */}
                  <img
                    src={eco.image}
                    srcSet={`${eco.imageMobile ?? eco.image} 640w, ${eco.image} 1280w`}
                    sizes={
                      "(min-width: 1920px) 597px, (min-width: 1024px) calc((100vw - 128px) / 3), (min-width: 768px) calc((100vw - 96px) / 3), (min-width: 640px) calc((100vw - 84px) / 2), calc((100vw - 60px) / 2)"
                    }
                    alt={""}
                    loading="lazy"
                    decoding="async"
                    fetchPriority="low"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.07]"
                  />

                  {/* Gradient — lifts from bottom */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#001224]/90 via-[#001224]/30 to-transparent group-hover:from-[#001224]/75 transition-colors duration-300" />

                  {/* White reveal bar at bottom edge */}
                  <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-white/60 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out" />

                  {/* Text */}
                  <div className="relative z-10 flex h-full lg:p-6 items-end justify-between gap-2 p-3 sm:p-4">
                    {false}
                    <p className="text-white font-black lg:text-[22px] tracking-tight leading-tight text-[16px] sm:text-base">
                      {industry}
                    </p>
                    {
                      <ArrowRight
                        aria-hidden="true"
                        className="size-4 shrink-0 text-white rtl:rotate-180"
                      />
                    }
                  </div>
                </a>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
