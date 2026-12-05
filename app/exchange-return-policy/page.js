import StorefrontPageShell from "@/components/StorefrontPageShell";
import InfoPageLayout from "@/components/InfoPageLayout";

export const instant = false;

export const metadata = {
  title: "Exchange & Return Policy — Storelo",
  description: "Storelo 14-day easy exchange and return policy for dresses, shoes, bags, and essentials.",
};

const SECTIONS = [
  {
    heading: "14-Day Easy Exchange & Return",
    paragraphs: [
      "At Storelo, we want you to love every piece you order. If an item does not fit as expected or arrived with an issue, you may request an exchange or return within 14 days of delivery.",
    ],
    items: [
      "Items must be unused, unworn, unwashed, and free of perfume or makeup marks.",
      "Original Storelo price tags, barcode labels, and packaging must remain intact.",
      "Footwear and handbags must be returned with their original boxes and dust covers.",
    ],
  },
  {
    heading: "Non-Returnable Items",
    items: [
      "Items marked as Final Sale or Clearance unless received damaged or defective.",
      "Customized or altered garments.",
      "Accessories and personal care essentials once opened from sealed packaging.",
    ],
  },
  {
    heading: "How Refunds & Exchanges Work",
    paragraphs: [
      "Once your returned parcel passes our quick quality inspection (usually within 2–3 working days of receipt), we process size exchanges immediately or issue store credit / card refunds depending on your original payment method.",
    ],
  },
];

export default function ExchangeReturnPolicyPage() {
  return (
    <StorefrontPageShell>
      <InfoPageLayout
        eyebrow="Customer Care"
        title="Exchange & Return Policy"
        subtitle="Shop with peace of mind — straightforward 14-day exchanges and returns across Storelo collections."
        sections={SECTIONS}
        cta={{
          heading: "Need to Initiate an Exchange or Return?",
          text: "Send us your Order Number and item details through our Contact Us form and our team will assist you right away.",
          label: "Contact Support",
          href: "/contact-us",
          secondaryLabel: "Read FAQs",
          secondaryHref: "/faqs",
        }}
      />
    </StorefrontPageShell>
  );
}
