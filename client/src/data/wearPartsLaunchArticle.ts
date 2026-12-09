import type { DispatchArticle } from "./news";

const cover = "/images/mixer-parts/hero/mixer-wear-parts-collection";
const mixingArms = "/images/news/mixer-arms-in-plywood-crate";

export const wearPartsLaunchArticle: DispatchArticle = {
  id: "launch-of-sureaywearparts-com-mixing-plant-wear-parts",
  tag: "COMPANY NEWS",
  date: "08.DEC.2026",
  title:
    "Sureay Launches Dedicated Platform for Replacement Wear Parts for Mixing Plants",
  seoTitle:
    "Sureay Launches Dedicated Hub for Mixing Plant Replacement Wear Parts",
  exactSeoTitle: true,
  metaDescription:
    "Sureay introduces sureaywearparts.com, a dedicated platform for replacement wear parts for concrete, asphalt, and stabilized soil mixing plants. Browse by model or request fitment quotes.",
  excerpt:
    "Mixing plant operators can order replacement parts through sureay.com or the new Sureay Wear Parts website. Both sites connect buyers with the same Sureay team.",
  image: `${cover}-1200w.webp`,
  imageSrcSet: `${cover}-480w.webp 480w, ${cover}-800w.webp 800w, ${cover}-1200w.webp 1200w`,
  imageAlt:
    "Replacement wear parts for mixing plants, including cast liners, mixing blades, and arms",
  imageWidth: 1200,
  imageHeight: 800,
  readTime: "3 MIN",
  content: [
    {
      type: "paragraph",
      value:
        "Sureay has launched [Sureay Wear Parts](https://sureaywearparts.com/), a dedicated catalog for concrete, asphalt, and stabilized soil mixing plants. You can order replacement wear parts through either website. Browse the [mixing plant wear parts catalog on sureay.com](/mixer-wear-parts), or use the specialist site to look up parts by equipment type, brand, and model.",
    },
    {
      type: "paragraph",
      value:
        "If your plant already buys [industrial blades](/products) from Sureay, you can send your usual contact a wear parts order along with your blade requirements. Include the machine model and quantities for each line item so we can quote the order together.",
    },
    {
      type: "h2",
      value: "Why We Built a Separate Site for Mixing Plant Wear Parts",
    },
    {
      type: "paragraph",
      value:
        "A replacement liner can have the right wear face and still have a bolt pattern that will not line up with the mixer wall. When a maintenance team is working toward a scheduled shutdown, a photo of the mounting face, a casting mark, and the mixer model can help identify the part before the order is placed.",
    },
    {
      type: "paragraph",
      value:
        "The [specialist wear parts catalog](https://sureaywearparts.com/products/) follows the way maintenance teams identify a part in the plant.",
    },
    {
      type: "list",
      value: "",
      items: [
        "**Equipment and model.** Look up liners, mixing blades, arms, and scrapers by mixer type. The concrete mixer catalog also groups parts by manufacturer and model.",
        "**Fitment.** Add the parts you need to an inquiry list and send it with an OEM part number, a drawing, or photos of the worn component.",
        "**Material.** Tell us what aggregate the plant processes and whether the old part wore thin or fractured. That helps us assess the grade for the replacement.",
      ],
    },
    {
      type: "h2",
      value: "Where to Find Wear Parts for Your Plant",
    },
    {
      type: "paragraph",
      value:
        "Founded in 2008, Sureay supplies replacement castings for the following plant applications. Choose the type of equipment you are repairing to see the relevant parts.",
    },
    {
      type: "list",
      value: "",
      items: [
        "**[Concrete mixer wear parts](/mixer-wear-parts/concrete-mixing-plant).** Find floor tiles, wall liners, mixing blades, scrapers, and arms for twin-shaft, planetary, and pan mixers.",
        "**[Asphalt mixing plant wear parts](/mixer-wear-parts/asphalt-mixing-plant).** Browse liners, paddle tips, and arms for the mixing chamber.",
        "**Stabilized soil mixers and hoppers.** The specialist site has sections for [stabilized soil mixer parts](https://sureaywearparts.com/mixer-parts/stabilized-soil/) and [plant hopper liners](https://sureaywearparts.com/plant-parts/hopper-liners/).",
      ],
    },
    {
      type: "image",
      value: `${mixingArms}.webp`,
      imageSrcSet: `${mixingArms}-400w.webp 400w, ${mixingArms}-800w.webp 800w, ${mixingArms}.webp 1920w`,
      imageWidth: 1920,
      imageHeight: 1080,
      imageAlt:
        "Gray cast mixing arms packed in a plywood crate, with their mounting holes visible",
      imageCaption: "Replacement mixing arms packed in a plywood crate.",
    },
    {
      type: "h2",
      value: "How to Order Through Either Website",
    },
    {
      type: "paragraph",
      value:
        "Both sites connect you with the same Sureay engineering, sales, and delivery team. Tell us the part quantity, destination, and planned maintenance date when you request pricing.",
    },
    {
      type: "list",
      value: "",
      items: [
        "**Order through sureay.com.** [Request a wear parts quote from Sureay](/contact). You can include mixer wear parts, custom castings, and industrial blades in the same request, or place a repeat order with your usual contact.",
        "**Order through sureaywearparts.com.** Select parts for your machine and [send your inquiry list to Sureay Wear Parts](https://sureaywearparts.com/inquiry/). You can attach drawings or photos for a fitment check.",
      ],
    },
    {
      type: "paragraph",
      value:
        "For an example of how a mixed set of liners, arms, and paddles is packed for delivery, see our [SICOMA mixer wear parts shipment to Poland](/news/sicoma-mao-6000-4000-wear-parts-shipped-to-poland).",
    },
    {
      type: "h2",
      value: "Frequently Asked Questions",
    },
    {
      type: "faq",
      value: "",
      faqItems: [
        {
          question:
            "How do I confirm fitment when ordering replacement wear parts for my mixing plant?",
          answer:
            "Send the mixer type, brand, model, and original part number through either site. If the part number is missing, include a drawing or photos of both faces with the main mounting dimensions. These are the details we use when [matching a replacement wear part without a drawing](/news/mixer-wear-parts-oem-matching).",
        },
        {
          question:
            "Should I choose High-Chrome White Iron (Cr20/Cr26) or Ni-Hard 4 for my mixer?",
          answer:
            "Ni-Hard 4 is used for cast mixer liners. High-chrome white iron grades such as Cr20 and Cr26 are options where hard aggregate causes severe sliding abrasion. If the old liner cracked around a bolt hole, check its seating and impact load before specifying a harder grade. Our [mixer liner material guide](/news/concrete-mixer-liner-material-ni-hard-vs-high-chrome) explains how to assess these wear patterns.",
        },
        {
          question:
            "Can you manufacture custom mixer wear parts from drawings or worn samples?",
          answer:
            "Yes. In addition to standard OEM-compatible replacement liners, mixing blades, scrapers, and arms, our foundry supports custom casting and machining based on 2D/3D drawings or physical samples. This is especially useful for older mixing plants, discontinued OEM models, or custom hopper and stabilized soil chute linings.",
        },
        {
          question:
            "If I already buy industrial blades from sureay.com, can I consolidate orders with sureaywearparts.com?",
          answer:
            "Yes. You can order wear parts directly through sureay.com or through sureaywearparts.com. Include your existing order reference and list the blades and castings you want shipped together. Your Sureay contact can confirm packing, lead times, and consolidated shipping for that order.",
        },
      ],
    },
  ],
};
