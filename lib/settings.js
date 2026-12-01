import connectDB from "@/lib/mongodb";
import Setting from "@/lib/models/Setting";

export const defaultSettings = {
  storeName: "Storelo",
  logo: "",
  supportEmail: "",
  currency: "USD",
  locale: "en-US",
  lowStockLimit: 10,
  allowBackorder: false,
  orderPrefix: "STL",
  hero: {
    before: "Style That Speaks,",
    accent: "Elegance",
    after: "That Lasts.",
    text: "Discover the perfect blend of fashion and elegance with our collection of dresses, shoes, and bags. Find your style, express yourself, and make every moment fashionable.",
    buttonLabel: "Shop Now",
    buttonHref: "#products",
  },
  footer: {
    heading: "Shop with Confidence",
    text: "Quality products, trusted service, and a better shopping experience — every time you shop with us.",
    buttonLabel: "Start Shopping",
    buttonHref: "#products",
  },
  banners: [], 
  services: [],
  splits: [],
};

function text(value, fallback) {
  return typeof value === "string" && value.trim() ? value : fallback;
}

// Mongo ke andaruni fields hata deta hai — ye client components me nahi bhej sakte
function stripMongoFields(doc) {
  const copy = { ...doc };
  delete copy._id;
  delete copy.__v;
  delete copy.createdAt;
  delete copy.updatedAt;
  delete copy.key;
  return copy;
}

export async function getSettings() {
  try {
    await connectDB();
    const doc = await Setting.findOne({ key: "store" }).lean();
    if (!doc) return structuredClone(defaultSettings);

    // ObjectId/Date client components me nahi bhej sakte — nikaal do
    const saved = stripMongoFields(doc);

    // Mongo me khali string ("") save ho jaye to default text wapas lao
    const savedHero = saved.hero || {};
    const savedFooter = saved.footer || {};

    return {
      ...defaultSettings,
      ...saved,
      storeName: text(saved.storeName, defaultSettings.storeName),
      hero: {
        before: text(savedHero.before, defaultSettings.hero.before),
        accent: text(savedHero.accent, defaultSettings.hero.accent),
        after: text(savedHero.after, defaultSettings.hero.after),
        text: text(savedHero.text, defaultSettings.hero.text),
        buttonLabel: text(savedHero.buttonLabel, defaultSettings.hero.buttonLabel),
        buttonHref: text(savedHero.buttonHref, defaultSettings.hero.buttonHref),
      },
              footer: {
        heading: text(savedFooter.heading, defaultSettings.footer.heading),
        text: text(savedFooter.text, defaultSettings.footer.text),
        buttonLabel: text(savedFooter.buttonLabel, defaultSettings.footer.buttonLabel),
        buttonHref: text(savedFooter.buttonHref, defaultSettings.footer.buttonHref),
      },

      banners: Array.isArray(saved.banners)   // 👈 yahan
        ? saved.banners
            .filter(
              (banner) =>
                banner &&
                typeof banner.image === "string" &&
                banner.image.trim()
            )
            .map((banner) => ({
              image: banner.image.trim(),
              title: text(banner.title, ""),
              subtitle: text(banner.subtitle, ""),
              link: text(banner.link, "#products"),
              active: banner.active !== false,
            }))
        : [],

      services: Array.isArray(saved.services)
        ? saved.services.map(stripMongoFields)
        : [],

              splits: Array.isArray(saved.splits)
        ? saved.splits.map((s) => ({
            heading: text(s.heading, ""),
            text: text(s.text, ""),
            buttonLabel: text(s.buttonLabel, "Shop Now"),
            buttonHref: text(s.buttonHref, "#products"),
            images: Array.isArray(s.images)
              ? s.images.filter((img) => typeof img === "string" && img.trim())
              : [],
            active: s.active !== false,
          }))
        : [],
    };
  } catch (error) {
    console.error("Settings read error:", error?.message);
    return structuredClone(defaultSettings);
  }
}