import { useEffect, useState } from "react";
import { ArrowRight, Maximize2, Play } from "lucide-react";
import { Link } from "wouter";
import SEO from "@/components/common/SEO";
import { useTranslation } from "@/lib/useTranslation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import "./company-about.css";

export default function CompanyAbout({
  milestones,
}: {
  milestones: { year: string; titleKey: string; descKey: string }[];
}) {
  const { t, lang } = useTranslation();
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [launchBefore, launchAfter] = t(
    "companyAbout.story.launchDescription"
  ).split("{site}");
  const [contactBefore, contactAfter] = t("companyAbout.contact.body").split(
    "{email}"
  );
  const formatDate = (date: string) =>
    new Intl.DateTimeFormat(
      lang === "en" ? "en-GB" : lang === "pt" ? "pt-BR" : lang,
      { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }
    ).format(new Date(`${date}T00:00:00Z`));
  const timeline = [
    ...milestones.map(({ year, titleKey, descKey }) => ({
      year,
      title: t(titleKey),
      description: t(descKey),
    })),
    {
      year: "2026",
      title: t("companyAbout.story.launchTitle"),
      description: (
        <>
          {launchBefore}
          <a href="https://sureaywearparts.com/">
            <bdi>sureaywearparts.com</bdi>
          </a>
          {launchAfter}
        </>
      ),
    },
  ];

  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (!hash) return;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(hash)?.scrollIntoView();
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  return (
    <>
      <SEO
        title={t("companyAbout.seo.title")}
        exactTitle
        description={t("companyAbout.seo.description")}
        canonicalUrl="/about"
        ogImage="/images/about/factory-aerial-1280w.webp"
        socialImageAlt={t("companyAbout.hero.alt")}
        breadcrumbs={[
          { name: t("nav.home"), url: "/" },
          { name: t("nav.about"), url: "/about" },
        ]}
      />
      <Navbar />
      <main className="company-about">
        <section className="company-hero">
          <img
            src="/images/about/factory-aerial-1280w.webp"
            srcSet="/images/about/factory-aerial-640w.webp 640w, /images/about/factory-aerial-960w.webp 960w, /images/about/factory-aerial-1280w.webp 1280w, /images/about/factory-aerial-1663w.webp 1663w"
            sizes="100vw"
            width={1663}
            height={945}
            alt={t("companyAbout.hero.alt")}
            fetchPriority="high"
            decoding="async"
          />
          <div className="company-hero-copy site-content">
            <h1>{t("companyAbout.hero.title")}</h1>
            <p>{t("companyAbout.hero.location")}</p>
          </div>
        </section>

        <section
          id="businesses"
          className="site-content company-section company-profile"
        >
          <img
            src="/images/about/factory-entrance-960w.webp"
            srcSet="/images/about/factory-entrance-400w.webp 400w, /images/about/factory-entrance-640w.webp 640w, /images/about/factory-entrance-960w.webp 960w, /images/about/factory-entrance-1600w.webp 1600w"
            sizes="auto, (min-width: 768px) 48vw, 100vw"
            width={1600}
            height={900}
            alt={t("companyAbout.profile.alt")}
            loading="lazy"
            decoding="async"
          />
          <div>
            <h2>{t("companyAbout.profile.title")}</h2>
            <p>{t("companyAbout.profile.intro")}</p>
            <p>{t("companyAbout.profile.detail")}</p>
            <Link className="company-link" href="/capabilities">
              {t("companyAbout.profile.link")} <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section
          id="manufacturing"
          className="site-content company-section company-factory"
        >
          <div>
            <h2>{t("companyAbout.factory.title")}</h2>
            <p>{t("companyAbout.factory.blades")}</p>
            <p>{t("companyAbout.factory.parts")}</p>
          </div>
          {videoPlaying ? (
            <iframe
              className="company-factory-video"
              src="https://www.youtube.com/embed/UfjqDYlewko?autoplay=1"
              title={t("companyAbout.factory.videoTitle")}
              allow="autoplay; encrypted-media; picture-in-picture"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          ) : (
            <button
              className="company-factory-video"
              type="button"
              onClick={() => setVideoPlaying(true)}
            >
              <img
                src="/images/about/cnc-workshop.webp"
                srcSet="/images/about/cnc-workshop-400w.webp 400w, /images/about/cnc-workshop-768w.webp 768w, /images/about/cnc-workshop.webp 1272w"
                sizes="auto, (min-width: 768px) 48vw, 100vw"
                width={1272}
                height={702}
                alt=""
                loading="lazy"
                decoding="async"
              />
              <span>
                <Play size={22} aria-hidden="true" fill="currentColor" />
                {t("companyAbout.factory.watch")}
              </span>
            </button>
          )}
        </section>

        <section id="story" className="site-content company-section">
          <h2>{t("companyAbout.story.title")}</h2>
          <div className="company-story-layout">
            <ol className="company-history">
              {timeline.map(({ year, title, description }) => (
                <li key={year}>
                  <time dateTime={year}>{year}</time>
                  <div>
                    <h3>{title}</h3>
                    <p>{description}</p>
                  </div>
                </li>
              ))}
            </ol>
            <figure id="certifications" className="company-story-certificate">
              <Dialog>
                <DialogTrigger asChild>
                  <button
                    type="button"
                    aria-label={t("companyAbout.certificate.enlarge")}
                  >
                    <img
                      src="/images/about/iso-9001-2015-certificate-400w.webp"
                      srcSet="/images/about/iso-9001-2015-certificate-400w.webp 400w, /images/about/iso-9001-2015-certificate-800w.webp 800w, /images/about/iso-9001-2015-certificate.webp 1086w"
                      sizes="auto, (min-width: 768px) 320px, 260px"
                      width={1086}
                      height={1448}
                      alt={t("companyAbout.certificate.alt")}
                      loading="lazy"
                      decoding="async"
                    />
                    <span>
                      <Maximize2 size={17} aria-hidden="true" />
                    </span>
                  </button>
                </DialogTrigger>
                <DialogContent
                  closeLabel={t("common.close")}
                  className="company-certificate-dialog max-h-[92dvh] overflow-y-auto md:flex md:max-w-xl md:flex-col md:gap-3"
                >
                  <div className="grid gap-4 md:gap-3">
                    <DialogTitle>
                      {t("companyAbout.certificate.title")}
                    </DialogTitle>
                    <DialogDescription>
                      {t("companyAbout.certificate.scope")}
                    </DialogDescription>
                    <p className="text-sm">
                      {t("companyAbout.certificate.issuer")}{" "}
                      {t("companyAbout.certificate.validity")
                        .split(/(\{from\}|\{to\})/)
                        .map(part =>
                          part === "{from}" ? (
                            <time key={part} dateTime="2024-01-27">
                              {formatDate("2024-01-27")}
                            </time>
                          ) : part === "{to}" ? (
                            <time key={part} dateTime="2027-01-26">
                              {formatDate("2027-01-26")}
                            </time>
                          ) : (
                            part
                          )
                        )}
                    </p>
                  </div>
                  <img
                    src="/images/about/iso-9001-2015-certificate.webp"
                    srcSet="/images/about/iso-9001-2015-certificate-400w.webp 400w, /images/about/iso-9001-2015-certificate-800w.webp 800w, /images/about/iso-9001-2015-certificate.webp 1086w"
                    sizes="(min-width: 768px) and (max-height: 700px) min(360px, 69dvh), (min-width: 768px) min(480px, 54dvh), 90vw"
                    width={1086}
                    height={1448}
                    alt={t("companyAbout.certificate.detailAlt")}
                    className="mx-auto h-auto w-full md:min-h-0 md:w-auto md:max-h-[min(72dvh,40rem)] md:object-contain"
                    draggable={false}
                  />
                </DialogContent>
              </Dialog>
              <figcaption id="precision">
                {t("companyAbout.certificate.title")}
              </figcaption>
            </figure>
          </div>
        </section>

        <section id="work-with-sureay" className="company-contact">
          <div className="company-contact-inner">
            <div>
              <h2>{t("companyAbout.contact.title")}</h2>
              <p>
                {contactBefore}
                <a href="mailto:lynn@sureay.com">
                  <bdi>lynn@sureay.com</bdi>
                </a>
                {contactAfter}
              </p>
            </div>
            <Link className="company-button" href="/contact">
              {t("cta.getQuote")}
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
