import FaqItem from "@/components/ui/FaqItem";
import { FAQ_ITEM_IDS } from "@/data/homeData";
import { useTranslation } from "@/lib/useTranslation";
const RFQ_IMAGE = "/images/home/rfq-workshop-discussion";
const RFQ_SRC_SET = [360, 600, 900, 1280, 1708]
  .map(width => `${RFQ_IMAGE}-${width}w.webp ${width}w`)
  .join(", ");
const RFQ_SIZES =
  "(min-width: 1920px) 795px, (min-width: 1024px) calc((100vw - 156px) / 2.22), (min-width: 768px) calc((100vw - 104px) / 2.22), (min-width: 640px) calc(100vw - 72px), calc(100vw - 48px)";
export default function TechnicalFAQ() {
  const { t } = useTranslation();
  const questions = FAQ_ITEM_IDS.map((id, i) => (
    <FaqItem
      key={id}
      q={t(`home.faq.items.q${id}`)}
      a={t(`home.faq.items.a${id}`)}
      defaultOpen={i === 0}
    />
  ));
  return (
    <section
      aria-labelledby="home-rfq-questions"
      className="home-section bg-white"
    >
      <div className="home-content grid grid-cols-1 items-center gap-6 md:grid-cols-[minmax(0,1.22fr)_minmax(0,1fr)] md:gap-8 lg:gap-[60px]">
        <div>
          <h2 id="home-rfq-questions" className="home-section-title mb-5">
            {t("home.faq.headline")}
          </h2>
          <div>{questions}</div>
        </div>
        <img
          src={`${RFQ_IMAGE}-900w.webp`}
          srcSet={RFQ_SRC_SET}
          sizes={RFQ_SIZES}
          width={1708}
          height={1298}
          alt={t("home.faq.imageAlt")}
          loading="lazy"
          decoding="async"
          className="block aspect-[4/3] w-full max-h-none object-cover object-right"
        />
      </div>
    </section>
  );
}
