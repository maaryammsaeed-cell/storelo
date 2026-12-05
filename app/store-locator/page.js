import StorefrontPageShell from "@/components/StorefrontPageShell";
import InfoPageLayout from "@/components/InfoPageLayout";

export const instant = false;

export const metadata = {
  title: "Store Locator — Storelo",
  description: "Visit Storelo flagship stores and retail boutiques across major cities.",
};

const SECTIONS = [
  {
    heading: "Lahore — Gulberg Flagship Store",
    items: [
      { label: "Address", detail: "Suite 14, Fashion Arcade, Main Boulevard, Gulberg III, Lahore" },
      { label: "Hours", detail: "Monday – Sunday: 11:00 AM – 10:00 PM" },
      { label: "Phone", detail: "+92 (0)42 323-882-45" },
      { label: "Available", detail: "Women's Dresses, Handbags, Footwear & Exclusive Sale Picks" },
    ],
  },
  {
    heading: "Karachi — Clifton Boutique",
    items: [
      { label: "Address", detail: "Ground Floor, Oceanfront Galleria, Block 4, Clifton, Karachi" },
      { label: "Hours", detail: "Monday – Sunday: 11:30 AM – 10:30 PM" },
      { label: "Phone", detail: "+92 (0)42 111-738-245" },
      { label: "Available", detail: "Seasonal Ready-to-Wear, Bags & Footwear" },
    ],
  },
  {
    heading: "Islamabad — F-7 Markaz Studio",
    items: [
      { label: "Address", detail: "Plot 8-B, Jinnah Super Market, Sector F-7, Islamabad" },
      { label: "Hours", detail: "Monday – Sunday: 11:00 AM – 9:30 PM" },
      { label: "Available", detail: "Full Storelo Apparel, Everyday Essentials & In-Store Exchanges" },
    ],
  },
];

export default function StoreLocatorPage() {
  return (
    <StorefrontPageShell>
      <InfoPageLayout
        eyebrow="Our Stores"
        title="Store Locator"
        subtitle="Experience Storelo collections in person at our flagship boutiques across Pakistan."
        sections={SECTIONS}
        cta={{
          heading: "Looking for Something Specific?",
          text: "Check stock online or reach out to our team before visiting a store.",
          label: "Shop Online",
          href: "/shop",
          secondaryLabel: "Contact Us",
          secondaryHref: "/contact-us",
        }}
      />
    </StorefrontPageShell>
  );
}
