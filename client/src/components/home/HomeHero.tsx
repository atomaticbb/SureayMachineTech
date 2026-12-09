import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { Pause, Play } from "lucide-react";
import { useTranslation } from "@/lib/useTranslation";
const HERO_SLIDES = [
  {
    labelKey: "nav.industrialBlades",
    titleKey: "home.hero.headline",
    bodyKey: "home.hero.body",
    altKey: "home.hero.imageAlt",
    image: "/images/hero/homehero.webp",
    mobileImage: "/images/home/hero-blades-mobile.webp",
    width: 1680,
    height: 620,
  },
  {
    labelKey: "nav.mixerWearParts",
    titleKey: "mixer.hub.title",
    bodyKey: "home.hero.mixerBody",
    altKey: "home.hero.mixerImageAlt",
    image: "/images/home/hero-mixer-chamber-1920w.webp",
    mobileImage: "/images/home/hero-mixer-mobile.webp",
    width: 1920,
    height: 1080,
  },
] as const;
export default function HomeHero() {
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const isPlaying = playing && !reduceMotion;
  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setTimeout(() => {
      setActive(current => (current + 1) % HERO_SLIDES.length);
    }, 7000);
    return () => window.clearTimeout(timer);
  }, [active, isPlaying]);
  return (
    <section
      aria-label={t("home.hero.highlights")}
      aria-roledescription={t("home.hero.carousel")}
      className="relative h-[calc(100svh-153px-env(safe-area-inset-bottom))] min-h-[460px] overflow-hidden bg-[#0b1827] lg:h-[calc(100svh-74px)] lg:min-h-[560px]"
    >
      {HERO_SLIDES.map((slide, index) => {
        const visible = active === index;
        const Heading = index === 0 ? "h1" : "h2";
        return (
          <div
            key={slide.labelKey}
            role="group"
            aria-label={t(slide.labelKey)}
            aria-roledescription={t("home.hero.slide")}
            aria-hidden={!visible}
            className={`absolute inset-0 motion-safe:transition-opacity motion-safe:duration-500 ${visible ? "opacity-100" : "pointer-events-none opacity-0"}`}
          >
            <picture>
              <source media="(max-width: 639px)" srcSet={slide.mobileImage} />
              {index === 1 && (
                <source
                  srcSet={`/images/home/hero-mixer-chamber-960w.webp 960w, ${slide.image} 1920w`}
                  sizes="100vw"
                />
              )}
              <img
                src={slide.image}
                alt={t(slide.altKey)}
                fetchPriority={index === 0 ? "high" : "low"}
                loading={index === 0 ? "eager" : "lazy"}
                decoding="async"
                width={slide.width}
                height={slide.height}
                className="absolute inset-0 h-full w-full object-cover"
              />
            </picture>
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#020b16]/95 via-[#071321]/40 to-transparent sm:bg-gradient-to-r rtl:sm:bg-gradient-to-l sm:from-[#020b16]/90 sm:via-[#071321]/40"
            />
            <div className="home-content relative mx-auto flex h-full max-w-7xl flex-col justify-end px-6 pb-24 sm:justify-center sm:px-8 sm:pb-12 lg:px-12">
              <Heading className="mb-4 max-w-2xl text-[32px] font-black leading-[1.08] tracking-tight text-white lg:text-[46px]">
                {t(slide.titleKey)}
              </Heading>
              <p className="max-w-xl text-[18px] leading-relaxed text-white/90">
                {t(slide.bodyKey)}
              </p>
            </div>
          </div>
        );
      })}
      <div className="home-content absolute inset-x-0 bottom-5 mx-auto flex max-w-7xl items-center px-6 sm:px-8 lg:px-12">
        {HERO_SLIDES.map((slide, index) => (
          <button
            key={slide.labelKey}
            type="button"
            aria-label={t(slide.labelKey)}
            aria-pressed={index === active}
            onClick={() => {
              setActive(index);
              setPlaying(false);
            }}
            className="grid min-h-11 min-w-11 place-items-center focus-visible:outline-2 focus-visible:outline-white"
          >
            <span
              className={`h-[3px] w-8 ${index === active ? "bg-white" : "bg-white/45"}`}
            />
          </button>
        ))}
        {!reduceMotion && (
          <button
            type="button"
            aria-label={t(playing ? "home.hero.pause" : "home.hero.play")}
            onClick={() => setPlaying(current => !current)}
            className="grid min-h-11 min-w-11 place-items-center text-white focus-visible:outline-2 focus-visible:outline-white"
          >
            {playing ? (
              <Pause className="size-4" />
            ) : (
              <Play className="size-4" />
            )}
          </button>
        )}
      </div>
    </section>
  );
}
