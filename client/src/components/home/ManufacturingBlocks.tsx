import { useTranslation } from "@/lib/useTranslation";
interface Block {
  labelKey: string;
  titleKey: string;
  summaryKey: string;
  pointKeys: [string, string];
  imageAltKey: string;
  image: {
    name: string;
    width: number;
    height: number;
    variants: number[];
  };
}
const IMAGE_SIZES =
  "(min-width: 1920px) 590px, (min-width: 1024px) calc((100vw - 150px) / 3), (min-width: 768px) calc((100vw - 92px) / 2), (min-width: 640px) calc(100vw - 74px), calc(100vw - 50px)";
const BLOCKS: Block[] = [
  {
    labelKey: "home.mfg.block1.label",
    titleKey: "home.mfg.block1.title",
    summaryKey: "home.mfg.block1.summary",
    pointKeys: ["home.mfg.block1.point1", "home.mfg.block1.point2"],
    imageAltKey: "home.mfg.block1.imageAlt",
    image: {
      name: "lathe-machining",
      width: 1280,
      height: 720,
      variants: [360, 480, 768, 1280],
    },
  },
  {
    labelKey: "home.mfg.block2.label",
    titleKey: "home.mfg.block2.title",
    summaryKey: "home.mfg.block2.summary",
    pointKeys: ["home.mfg.block2.point1", "home.mfg.block2.point2"],
    imageAltKey: "home.mfg.block2.imageAlt",
    image: {
      name: "blade-probe-inspection",
      width: 1200,
      height: 675,
      variants: [360, 480, 768, 1200],
    },
  },
  {
    labelKey: "home.mfg.block3.label",
    titleKey: "home.mfg.block3.title",
    summaryKey: "home.mfg.block3.summary",
    pointKeys: ["home.mfg.block3.point1", "home.mfg.block3.point2"],
    imageAltKey: "home.mfg.block3.imageAlt",
    image: {
      name: "marked-steel-billets",
      width: 1200,
      height: 675,
      variants: [360, 480, 768, 1200],
    },
  },
];
export default function ManufacturingBlocks() {
  const { t } = useTranslation();
  return (
    <section className="home-section bg-white">
      <div className="bg-white">
        <div className="home-content max-w-7xl mx-auto px-6 sm:px-8 pb-5 lg:pb-6">
          {false}
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <h2 className={"home-section-title"}>{t("home.mfg.headline")}</h2>
          </div>
          {false}
        </div>
      </div>

      <div className="home-content max-w-7xl mx-auto px-6 sm:px-8">
        <div
          className={
            "grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-6"
          }
        >
          {BLOCKS.map(block => {
            const image = block.image;
            const imagePath = `/images/home/${image.name}`;
            return (
              <div
                key={block.titleKey}
                className={
                  "flex min-w-0 flex-col border border-[#E5E9EF] bg-white"
                }
              >
                <div>
                  <div className="relative overflow-hidden border-slate-200 aspect-video border-b bg-slate-100">
                    <img
                      src={`${imagePath}-${image.width}w.webp`}
                      srcSet={image.variants
                        .map(width => `${imagePath}-${width}w.webp ${width}w`)
                        .join(", ")}
                      sizes={IMAGE_SIZES}
                      width={image.width}
                      height={image.height}
                      alt={t(block.imageAltKey)}
                      loading="lazy"
                      decoding="async"
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                    {false}
                  </div>
                </div>

                <div className={"flex flex-1 flex-col gap-3 p-4"}>
                  {
                    <>
                      <h3 className="text-[18px] font-black leading-[1.2] tracking-tight text-[#001f4d]">
                        {t(block.titleKey)}
                      </h3>
                      <p className="text-[16px] leading-[1.4] text-slate-700">
                        {t(block.summaryKey)}
                      </p>
                    </>
                  }
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
