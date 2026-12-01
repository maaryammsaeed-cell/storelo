import mongoose from "mongoose";

const settingSchema = new mongoose.Schema(
  {
    // Sirf ek hi settings document rahega
    key: { type: String, unique: true, default: "store" },

    storeName: { type: String, default: "Storelo" },
    logo: { type: String, default: "" },
    supportEmail: { type: String, default: "support@storelo.com" },
    currency: { type: String, default: "USD" },
    locale: { type: String, default: "en-US" },
    lowStockLimit: { type: Number, default: 10, min: 0 },
    allowBackorder: { type: Boolean, default: false },
    orderPrefix: { type: String, default: "STL" },

    hero: {
      before: { type: String, default: "" },
      image: { type: String, default: "" },
      accent: { type: String, default: "" },
      after: { type: String, default: "" },
      text: { type: String, default: "" },
      buttonLabel: { type: String, default: "Shop Now" },
      buttonHref: { type: String, default: "#products" },
    },

    footer: {
      heading: { type: String, default: "" },
      text: { type: String, default: "" },
      buttonLabel: { type: String, default: "Start Shopping" },
      buttonHref: { type: String, default: "#products" },
    },
      banners: [
      {
        _id: false,
        image: { type: String, default: "" },
        title: { type: String, default: "" },
        subtitle: { type: String, default: "" },
        link: { type: String, default: "#products" },
        active: { type: Boolean, default: true },
      },
    ],
    services: [
      {
        _id: false,
        title: String,
        description: String,
      },
    ],

        splits: [
      {
        _id: false,
        heading: { type: String, default: "" },
        text: { type: String, default: "" },
        buttonLabel: { type: String, default: "Shop Now" },
        buttonHref: { type: String, default: "#products" },
        images: { type: [String], default: [] },   // 👈 yahan array
        active: { type: Boolean, default: true },
      },
    ],

    emailNotifications: { type: Boolean, default: true },
    orderNotifications: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Hot-reloading / dev mode mein schema updates pick karne ke liye cached model delete karein
if (mongoose.models.Setting) {
  delete mongoose.models.Setting;
}

export default mongoose.model("Setting", settingSchema);
