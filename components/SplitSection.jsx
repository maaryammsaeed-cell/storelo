import Image from "next/image";

export default function SplitSection({ data }) {
      const images = data?.images?.filter(Boolean) || [];
      if (images.length === 0 && !data?.heading) return null;

      return (
        <section className="grid w-full grid-cols-1 gap-8 px-5 py-14 sm:px-8 lg:grid-cols-2 lg:gap-14 lg:py-20">
          {/* LEFT: Flip Cards */}
          <div className="order-2 flex flex-col gap-6 lg:order-1">
            {images.map((src, i) => (
              <div
                key={`${src}-${i}`}
                className="group relative aspect-[4/5] w-full [perspective:1000px] cursor-pointer"
              >
                {/* Card inner jo hover par 180deg flip karega */}
                <div className="relative h-full w-full rounded-2xl transition-transform duration-700 [transform-style:preserve-3d]
                group-hover:[transform:rotateY(180deg)] shadow-md">
                  
                  {/* FRONT SIDE: Image */}
                  <div className="absolute inset-0 h-full w-full overflow-hidden rounded-2xl bg-[#e9e1d7] [backface-visibility:hidden]
                  [-webkit-backface-visibility:hidden]">
                    <Image
                      src={src}
                      alt={data.heading || "Feature"}
                      fill
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      className="object-cover"
                    />
                  </div>
    
                  {/* BACK SIDE: Same Image */}
                  <div className="absolute inset-0 h-full w-full overflow-hidden rounded-2xl bg-[#e9e1d7] [backface-visibility:hidden]
                  [-webkit-backface-visibility:hidden] [transform:rotateY(180deg)]">
                    <Image
                      src={src}
                      alt={data.heading || "Feature"}
                      fill
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      className="object-cover"
                    />
                  </div>

                </div>
              </div>
            ))}
          </div>

          {/* RIGHT: text — scroll par rukta hai */}
          <div className="order-1 self-start lg:order-2 lg:sticky lg:top-24">
            <div className="bg-[#F3EADF] px-2 py-6 lg:px-10 lg:py-14">
              <h2 className="font-playfair text-4xl uppercase leading-tight text-[#2C2523] sm:text-5xl">
                {data.heading}
              </h2>

              <p className="mt-6 max-w-md text-sm leading-7 text-[#7A6F6B]">
                {data.text}
              </p>

              <a
                href={data.buttonHref}
                className="mt-8 inline-block border-b border-[#2C2523] pb-1 text-[11px] uppercase tracking-[0.25em] text-[#2C2523]"
              >
                {data.buttonLabel}
              </a>
            </div>
          </div>
        </section>
      );
    }