import InquiryForm from "@/components/common/InquiryForm";
import { useTranslation } from "@/lib/useTranslation";
import { gtagEvent } from "@/lib/gtag";
export default function ContactRFQ({
  productName,
  messagePlaceholder,
  formLocation = "homepage_bottom",
  eventCategory = "homepage_rfq",
  hideIntro = false,
}: {
  productName?: string;
  /** Product-specific example for the message field. Falls back to the
   *  brand-neutral global placeholder when a page has no better example. */
  messagePlaceholder?: string;
  formLocation?: string;
  eventCategory?: string;
  hideIntro?: boolean;
} = {}) {
  const { t } = useTranslation();
  return (
    <section
      id="contact"
      className="site-section home-section py-16 lg:py-24 bg-white"
    >
      <div className="home-content max-w-7xl mx-auto px-6 sm:px-8">
        <div className={hideIntro ? "mb-5 lg:mb-6" : "mb-10 lg:mb-14"}>
          <h2 className="home-section-title font-black text-2xl md:text-3xl lg:text-[38px] text-[#003366] tracking-tight leading-[1.05]">
            {t("contact.section.title")}
          </h2>
          {!hideIntro && <div className="w-16 h-[3px] bg-slate-300 mt-5" />}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-stretch">
          {/* Left: Contact channels */}
          <div className="flex flex-col gap-6 py-10">
            <div>
              <h3 className="home-contact-subheading font-black text-2xl text-[#003366] tracking-tight leading-[1.05] mb-1">
                {t("contact.channels.title")}
              </h3>
              {!hideIntro && (
                <p className="text-sm text-slate-600">
                  {t("contact.channels.subtitle")}
                </p>
              )}
            </div>

            {/* Email */}
            <a
              href="mailto:lynn@sureay.com"
              onClick={() =>
                gtagEvent("email_click", { link_location: "contact_rfq" })
              }
              className="group block"
            >
              <div className="bg-slate-50 p-5 border border-slate-200 hover:border-[#003366] shadow-none transition-all duration-300 rounded-none">
                <div className="flex items-center gap-4">
                  <div className="flex-shrink-0 w-12 h-12 bg-[#e8eef5] rounded-none flex items-center justify-center group-hover:bg-[#d0dcea] transition-colors duration-300">
                    <svg
                      className="w-5 h-5 text-[#003366]"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                      />
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[12px] text-muted-foreground font-bold  tracking-widest mb-1">
                      {t("contact.channels.emailUs")}
                    </div>
                    <div className="text-sm font-bold text-[#003366] group-hover:text-[#003366] transition-colors truncate">
                      lynn@sureay.com
                    </div>
                    <div className="mt-1.5 inline-flex items-center gap-1.5 bg-[#003366]/8 border border-[#003366]/20 px-2 py-0.5">
                      <span className="block w-1.5 h-1.5 rounded-full bg-[#003366]" />
                      <span className="text-[12px] font-black text-[#003366]  tracking-widest">
                        {t("contact.channels.engineerResponse")}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </a>

            {/* Phone */}
            <a
              href="tel:+8618005550657"
              onClick={() =>
                gtagEvent("phone_click", { link_location: "contact_rfq" })
              }
              className="group block"
            >
              <div className="bg-slate-50 p-5 border border-slate-200 hover:border-[#003366] shadow-none transition-all duration-300 rounded-none">
                <div className="flex items-center gap-4">
                  <div className="flex-shrink-0 w-12 h-12 bg-[#e8eef5] rounded-none flex items-center justify-center group-hover:bg-[#d0dcea] transition-colors duration-300">
                    <svg
                      className="w-5 h-5 text-[#003366]"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                      />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <div className="text-[12px] text-muted-foreground font-bold  tracking-widest mb-1">
                      {t("contact.channels.callUs")}
                    </div>
                    <div className="text-sm font-bold text-[#003366] group-hover:text-[#003366] transition-colors">
                      +86 180 0555 0657
                    </div>
                  </div>
                </div>
              </div>
            </a>

            {/* WhatsApp */}
            <a
              href="https://wa.me/8618005550657"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                gtagEvent("whatsapp_click", { link_location: "contact_rfq" })
              }
              className="group block"
            >
              <div className="bg-slate-50 p-5 border border-slate-200 hover:border-[#003366] shadow-none transition-all duration-300 rounded-none">
                <div className="flex items-center gap-4">
                  <div className="flex-shrink-0 w-12 h-12 bg-[#e8eef5] rounded-none flex items-center justify-center group-hover:bg-[#d0dcea] transition-colors duration-300">
                    <svg
                      className="w-6 h-6 text-[#003366]"
                      fill="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[12px] text-muted-foreground font-bold  tracking-widest">
                        {t("contact.channels.whatsapp")}
                      </span>
                      <span className="relative flex items-center">
                        <span className="absolute inline-flex h-2 w-2 rounded-full bg-green-400 opacity-75 animate-ping" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-green-400" />
                      </span>
                      <span className="text-[12px] text-muted-foreground font-semibold">
                        {t("common.online")}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-[#003366] group-hover:text-[#003366] transition-colors">
                      {t("contact.channels.chatEngineer")}
                    </div>
                    <div className="text-[12px] text-muted-foreground font-semibold mt-0.5  tracking-widest">
                      {t("contact.channels.directSupport")}
                    </div>
                  </div>
                </div>
              </div>
            </a>
          </div>

          {/* Right: Quote form */}
          <div className="bg-white border border-slate-200 rounded-none flex flex-col p-4 sm:p-6 shadow-sm">
            <h3 className="home-contact-subheading font-black text-2xl text-[#003366] tracking-tight leading-[1.05] mb-3">
              {t("contact.form.title")}
            </h3>

            <InquiryForm
              productName={productName}
              messagePlaceholder={messagePlaceholder}
              formLocation={formLocation}
              eventCategory={eventCategory}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
