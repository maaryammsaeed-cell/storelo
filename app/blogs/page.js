import StorefrontPageShell from "@/components/StorefrontPageShell";
import InfoPageLayout from "@/components/InfoPageLayout";

export const instant = false;

export const metadata = {
  title: "Blogs — Storelo",
  description: "Style notes, seasonal wardrobe guides, and care tips from Storelo.",
};

const SECTIONS = [
  {
    heading: "Building a Capsule Wardrobe with Storelo Essentials",
    paragraphs: [
      "A refined wardrobe starts with versatile pieces you reach for every week: breathable cotton dresses, a structured everyday tote, and neutral footwear that transitions effortlessly from morning errands to evening plans.",
    ],
    items: [
      "Anchor your closet in warm neutrals like ivory, espresso, and sand.",
      "Pair tailored separates with statement bags to elevate minimal outfits.",
    ],
  },
  {
    heading: "How to Pair Bags & Shoes for Effortless Elegance",
    paragraphs: [
      "Coordinating accessories doesn't require an exact color match — instead, balance textures. Pair matte suede flats with a softly pebbled shoulder bag, or contrast crisp linen with glossy hardware accents.",
    ],
  },
  {
    heading: "Seasonal Care: Keeping Dresses & Footwear Fresh",
    paragraphs: [
      "Proper storage extends the life of your favorite pieces. Always air out garments after wear, stuff structured handbags with acid-free tissue paper when stored, and keep footwear inside breathable dust bags.",
    ],
  },
];

export default function BlogsPage() {
  return (
    <StorefrontPageShell>
      <InfoPageLayout
        eyebrow="Storelo Journal"
        title="Style & Fashion Blogs"
        subtitle="Editorial notes, styling inspiration, and garment care stories from the Storelo team."
        sections={SECTIONS}
        cta={{
          heading: "Shop the Looks",
          text: "Find featured dresses, shoes, and bags in our catalog.",
          label: "Shop Now",
          href: "/shop",
        }}
      />
    </StorefrontPageShell>
  );
}
