import StorefrontPageShell from "@/components/StorefrontPageShell";
import InfoPageLayout from "@/components/InfoPageLayout";

export const instant = false;

export const metadata = {
  title: "About Us — Storelo",
  description: "Discover Storelo: curated dresses, shoes, bags, and everyday essentials crafted for modern living.",
};

const SECTIONS = [
  {
    heading: "Style That Speaks, Elegance That Lasts",
    paragraphs: [
      "Storelo is a modern fashion and lifestyle e-commerce destination bringing together thoughtfully curated dresses, footwear, handbags, and everyday essentials in one seamless storefront.",
      "Our collections are designed for effortless versatility — whether you are dressing for daily wear, workdays, or festive occasions, every piece balances timeless silhouettes with lasting comfort.",
    ],
  },
  {
    heading: "What Sets Storelo Apart",
    items: [
      {
        label: "Curated Quality",
        detail: "Every fabric, stitch, sole, and clasp is selected for durability and refined finish.",
      },
      {
        label: "Transparent Shopping",
        detail: "Clear stock availability, honest pricing, and real-time order status updates.",
      },
      {
        label: "Dedicated Customer Care",
        detail: "Responsive support for sizing guidance, deliveries, and 14-day exchanges.",
      },
    ],
  },
];

export default function AboutUsPage() {
  return (
    <StorefrontPageShell>
      <InfoPageLayout
        eyebrow="Our Story"
        title="About Storelo"
        subtitle="Thoughtful design, dependable quality, and an elevated shopping experience."
        sections={SECTIONS}
        cta={{
          heading: "Explore Our Latest Collection",
          text: "Browse newly arrived dresses, bags, shoes, and seasonal favorites.",
          label: "Shop All Products",
          href: "/shop",
          secondaryLabel: "Find Our Stores",
          secondaryHref: "/store-locator",
        }}
      />
    </StorefrontPageShell>
  );
}
