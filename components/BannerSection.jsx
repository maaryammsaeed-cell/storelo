import Image from "next/image";
import Link from "next/link";

export default function BannerSection({ banners = [] }) {
  const activeBanners = banners.filter(
    (banner) => banner.active !== false && banner.image
  );

  if (activeBanners.length === 0) return null;

  return (
    <section className="pb-16 pt-6">
      return (
  <section className="pb-16 pt-6">

    {/* Heading */}
    <div className="mb-6 text-center">
      <h2 className="font-playfair text-4xl sm:text-5xl text-[#2C2523] tracking-tight">
        Just Dropped
      </h2>
      <p className="mt-3 text-sm text-[#5C534F]">
        Your next obsession just arrived — discover the latest pieces everyone will be talking about.
      </p>
    </div>

    {/* Banners grid — YEH PEHLE SE HAI */}
    <div className={activeBanners.length === 1 ? "w-full" : "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"}>
      ...
    </div>

  </section>
);

<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

        {activeBanners.map((banner, index) => (
          <Link
            key={`${banner.image}-${index}`}
            href={banner.link || "#products"}
            className="group relative block aspect-[16/9] overflow-hidden rounded-2xl bg-[#e9e1d7]"
          >
            <Image
              src={banner.image}
              alt={banner.title || "Promotional banner"}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover transition duration-500 group-hover:scale-105"
            />

            <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />

            <div className="absolute inset-x-0 bottom-0 p-5 text-white">
              {banner.title ? (
                <h3 className="font-playfair text-xl leading-tight">
                  {banner.title}
                </h3>
              ) : null}
              {banner.subtitle ? (
                <p className="mt-1 text-xs leading-5 text-white/85">
                  {banner.subtitle}
                </p>
              ) : null}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}