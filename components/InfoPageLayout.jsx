import Link from "next/link";

export default function InfoPageLayout({
  eyebrow = "Storelo Information",
  title,
  subtitle,
  sections = [],
  cta,
}) {
  return (
    <div className="mx-auto max-w-4xl px-5 py-14 sm:px-8">
      <header className="border-b border-[#ece8df] pb-8 text-center">
        <p className="text-[11px] font-medium uppercase tracking-[0.28em] text-[#8f8a7d]">
          {eyebrow}
        </p>
        <h1 className="mt-3 font-playfair text-3xl tracking-tight text-[#1f2119] sm:text-4xl">
          {title}
        </h1>
        {subtitle ? (
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-[#6b675e]">
            {subtitle}
          </p>
        ) : null}
      </header>

      <div className="mt-10 space-y-8">
        {sections.map((section) => (
          <section
            key={section.heading}
            className="rounded-xl border border-[#ece8df] bg-[#fdfcf9] p-6 sm:p-8"
          >
            <h2 className="text-base font-semibold tracking-wide text-[#1f2119]">
              {section.heading}
            </h2>

            {section.paragraphs?.map((para, idx) => (
              <p
                key={idx}
                className="mt-3 text-sm leading-7 text-[#4f4b44]"
              >
                {para}
              </p>
            ))}

            {section.items?.length ? (
              <ul className="mt-4 space-y-2.5 text-sm leading-6 text-[#4f4b44]">
                {section.items.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#222222]" />
                    <span>
                      {typeof item === "string" ? (
                        item
                      ) : (
                        <>
                          <strong className="font-semibold text-[#1f2119]">
                            {item.label}:{" "}
                          </strong>
                          {item.detail}
                        </>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}
      </div>

      {cta ? (
        <div className="mt-12 rounded-xl border border-[#ece8df] bg-[#f8f5ef] p-6 text-center sm:p-8">
          <h3 className="font-playfair text-xl text-[#1f2119]">{cta.heading}</h3>
          {cta.text ? (
            <p className="mx-auto mt-2 max-w-xl text-sm text-[#6b675e]">
              {cta.text}
            </p>
          ) : null}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={cta.href}
              className="inline-flex items-center justify-center rounded-full bg-[#222222] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-black"
            >
              {cta.label}
            </Link>
            {cta.secondaryHref ? (
              <Link
                href={cta.secondaryHref}
                className="inline-flex items-center justify-center rounded-full border border-[#222222] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#222222] transition hover:bg-[#222222] hover:text-white"
              >
                {cta.secondaryLabel}
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
