import { useState } from "react";
import { Link } from "wouter";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import SEO from "@/components/common/SEO";
import { getCategories, getMixerParts } from "@/data/locales";
import { useTranslation } from "@/lib/useTranslation";
import "./capabilities.css";

type ManufacturingStep = {
  title: string;
  image: string;
  srcSet?: string;
  width?: number;
  height?: number;
  alt: string;
  body: string;
};

export default function Capabilities() {
  const { t, lang } = useTranslation();
  const [selected, setSelected] = useState(0);
  const blades = getCategories(lang)
    .filter(item =>
      [
        "slitter-knives",
        "shredder-blades",
        "shear-blades",
        "log-saw-blades",
        "paper-cutting-knives",
        "wood-chipper-blades",
      ].includes(item.slug)
    )
    .map(item => ({
      name: item.shortName,
      image: item.heroImage,
      srcSet: ["log-saw-blades", "paper-cutting-knives"].includes(item.slug)
        ? [320, 640]
            .map(width =>
              item.heroImage.replace(".webp", `-${width}w.webp ${width}w`)
            )
            .join(", ")
        : undefined,
      href: "/categories/" + item.slug,
    }));
  const parts = getMixerParts(lang)
    .filter(item =>
      [
        "concrete-mixing-arm",
        "concrete-liner-plate",
        "concrete-mixer-blade",
        "asphalt-side-lining",
        "asphalt-spiral-blade",
        "asphalt-scraper",
      ].includes(item.id)
    )
    .map(item => ({
      name: item.name,
      href: item.link,
      image: "/images/mixer-parts/" + item.id + "/" + item.id + "-00-320w.webp",
      srcSet: [320, 640]
        .map(
          width =>
            `/images/mixer-parts/${item.id}/${item.id}-00-${width}w.webp ${width}w`
        )
        .join(", "),
    }));
  const families = [
    {
      id: "industrial-blades",
      name: t("capabilities.scope.blades"),
      products: blades,
      linkText: t("capabilities.scope.browseBlades"),
      href: "/products",
    },
    {
      id: "mixing-plant-wear-parts",
      name: t("capabilities.scope.parts"),
      products: parts,
      linkText: t("capabilities.scope.browseParts"),
      href: "/mixer-wear-parts",
    },
  ];
  const stages: ManufacturingStep[][] = [
    [
      {
        title: t("capabilities.blades.review.title"),
        image: "/images/capabilities/drawing-review-768w.webp",
        srcSet:
          "/images/capabilities/drawing-review-400w.webp 400w, /images/capabilities/drawing-review-768w.webp 768w, /images/capabilities/drawing-review-1280w.webp 1280w",
        width: 1280,
        height: 960,
        alt: t("capabilities.blades.review.alt"),
        body: t("capabilities.blades.review.body"),
      },
      {
        title: t("capabilities.blades.machine.title"),
        image: "/images/home/lathe-machining-768w.webp",
        alt: t("capabilities.blades.machine.alt"),
        body: t("capabilities.blades.machine.body"),
      },
      {
        title: t("capabilities.blades.inspect.title"),
        image: "/images/home/blade-probe-inspection-768w.webp",
        alt: t("capabilities.blades.inspect.alt"),
        body: t("capabilities.blades.inspect.body"),
      },
    ],
    [
      {
        title: t("capabilities.parts.identify.title"),
        image: "/images/news/mixer-wear-parts-oem-matching-pattern-number.webp",
        alt: t("capabilities.parts.identify.alt"),
        body: t("capabilities.parts.identify.body"),
      },
      {
        title: t("capabilities.parts.cast.title"),
        image:
          "/images/news/concrete-mixer-wear-parts/shell-moulding-line.webp",
        alt: t("capabilities.parts.cast.alt"),
        body: t("capabilities.parts.cast.body"),
      },
      {
        title: t("capabilities.parts.check.title"),
        image:
          "/images/news/sicoma-mao-6000-4000-poland/mixing-arms-in-crate-800w.webp",
        alt: t("capabilities.parts.check.alt"),
        body: t("capabilities.parts.check.body"),
      },
    ],
  ];

  return (
    <>
      <SEO
        title={t("capabilities.seo.title")}
        description={t("capabilities.seo.description")}
        canonicalUrl="/capabilities"
        ogImage="/images/capabilities/ulmake-grinder-1080w.webp"
        socialImageAlt={t("capabilities.hero.alt")}
      />
      <Navbar />
      <main className="cap-review">
        <header className="cap-intro">
          <img
            className="cap-hero-photo"
            src="/images/capabilities/ulmake-grinder-1080w.webp"
            srcSet="/images/capabilities/ulmake-grinder-640w.webp 640w, /images/capabilities/ulmake-grinder-1080w.webp 1080w, /images/capabilities/ulmake-grinder-1707w.webp 1707w"
            sizes="100vw"
            width={1707}
            height={1280}
            alt={t("capabilities.hero.alt")}
            fetchPriority="high"
            decoding="async"
          />
          <div className="cap-wrap cap-hero-copy">
            <h1>{t("capabilities.hero.title")}</h1>
            <p>{t("capabilities.hero.description")}</p>
          </div>
        </header>
        <section
          className="cap-process"
          id="manufacturing-process"
          aria-labelledby="cap-process-title"
        >
          <div className="cap-wrap">
            <div className="cap-process-head">
              <h2 id="cap-process-title">{t("capabilities.process.title")}</h2>
              <fieldset className="cap-switch">
                <legend className="sr-only">
                  {t("capabilities.process.legend")}
                </legend>
                {[
                  t("capabilities.process.bladesTab"),
                  t("capabilities.process.partsTab"),
                ].map((name, i) => (
                  <label key={name}>
                    <input
                      type="radio"
                      name="process-line"
                      checked={selected === i}
                      onChange={() => setSelected(i)}
                      aria-controls="cap-stages"
                    />
                    <span>{name}</span>
                  </label>
                ))}
              </fieldset>
            </div>
            <ol
              className="cap-stages"
              id="cap-stages"
              aria-label={t(
                selected === 0
                  ? "capabilities.process.bladesAria"
                  : "capabilities.process.partsAria"
              )}
            >
              {stages[selected].map(step => (
                <li key={step.title}>
                  <img
                    src={step.image}
                    srcSet={step.srcSet}
                    sizes="auto, (min-width: 1248px) 536px, (min-width: 700px) 44vw, 100vw"
                    alt={step.alt}
                    width={step.width ?? 640}
                    height={step.height ?? 360}
                    loading="lazy"
                    decoding="async"
                  />
                  <div className="cap-stage-copy">
                    <h3>{step.title}</h3>
                    <p>{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
        <section className="cap-scope" aria-labelledby="cap-scope-title">
          <div className="cap-wrap">
            <h2 id="cap-scope-title">{t("capabilities.scope.title")}</h2>
            <div className="cap-families">
              {families.map((family, index) => (
                <section
                  className="cap-family"
                  key={family.id}
                  id={family.id}
                  aria-labelledby={family.id + "-title"}
                >
                  <h3 id={family.id + "-title"}>{family.name}</h3>
                  <ul className="cap-gallery">
                    {family.products.map(product => (
                      <li key={product.href}>
                        <Link className="cap-product" href={product.href}>
                          <span className="cap-product-img">
                            <img
                              src={product.image}
                              srcSet={product.srcSet}
                              sizes="auto, (min-width: 860px) 11vw, 30vw"
                              alt=""
                              width={320}
                              height={240}
                              loading="lazy"
                              decoding="async"
                            />
                          </span>
                          <span className="cap-product-name">
                            {product.name}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <div className="cap-catalog-links">
                    <Link href={family.href}>{family.linkText}</Link>
                    {index === 1 && (
                      <a href="https://sureaywearparts.com/">
                        {t("capabilities.scope.byModel")}
                      </a>
                    )}
                  </div>
                </section>
              ))}
            </div>
          </div>
        </section>
        <section className="cap-cta">
          <div className="cap-wrap cap-cta-inner">
            <div>
              <h2>{t("capabilities.contact.title")}</h2>
              <p>{t("capabilities.contact.body")}</p>
            </div>
            <Link href="/contact" className="cap-cta-button">
              {t("cta.getQuote")}
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
