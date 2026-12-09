/**
 * MixerWearPartsTeaser — homepage section for the parallel Mixer Wear Parts
 * business line, shown right below "Markets We Serve". The header mirrors the
 * TabEcosystem section for consistency; the cards mirror the /mixer-wear-parts
 * "Two Plant Types" section (scene→products hover cross-fade, greyed down).
 */
import MixerCategoryCards from "@/components/product/MixerCategoryCards";
import { useLang } from "@/contexts/LangContext";
import { useTranslation } from "@/lib/useTranslation";
import { getMixerCategories } from "@/data/locales";
export default function MixerWearPartsTeaser() {
  const lang = useLang();
  const { t } = useTranslation();
  const mixerCategories = getMixerCategories(lang);
  return (
    <section
      aria-label={t("nav.mixerWearParts")}
      className="home-section bg-slate-50"
    >
      <div className="home-content max-w-7xl mx-auto px-6 sm:px-8">
        {/* Header — mirrors the TabEcosystem "Markets We Serve" section */}
        <div className={"mb-5 lg:mb-6"}>
          {false}
          <div className={"space-y-3"}>
            <h2 className="home-section-title font-black text-2xl md:text-3xl lg:text-[38px] text-[#001f4d] tracking-tight leading-[1.05]">
              {t("mixer.hub.title")}
            </h2>
            <p className="text-description text-muted-foreground leading-relaxed max-w-prose">
              {t("mixer.teaser.lead")}
            </p>
          </div>
          {false}
        </div>

        <MixerCategoryCards categories={mixerCategories} showDescriptions />
      </div>
    </section>
  );
}
