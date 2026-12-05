import StorefrontPageShell from "@/components/StorefrontPageShell";
import InfoPageLayout from "@/components/InfoPageLayout";

export const instant = false;

export const metadata = {
  title: "Payments — Storelo",
  description: "Accepted payment methods, card security, and Cash on Delivery details at Storelo.",
};

const SECTIONS = [
  {
    heading: "Accepted Payment Methods",
    paragraphs: [
      "Storelo offers flexible and secure ways to pay for your orders online and at delivery.",
    ],
    items: [
      {
        label: "Credit & Debit Cards",
        detail: "Pay seamlessly with Visa and Mastercard debit or credit cards.",
      },
      {
        label: "Cash on Delivery (COD)",
        detail: "Pay in cash directly to our delivery rider upon receiving your parcel.",
      },
    ],
  },
  {
    heading: "Payment Security & Verification",
    items: [
      "All online payment sessions are protected with encrypted transport security.",
      "Stock is temporarily reserved during checkout so your selected items stay available while you complete payment.",
      "An itemized order confirmation and receipt is available in your Account → My Orders.",
    ],
  },
];

export default function PaymentsPage() {
  return (
    <StorefrontPageShell>
      <InfoPageLayout
        eyebrow="Checkout & Billing"
        title="Payments"
        subtitle="Safe, transparent, and convenient payment options tailored to your checkout preference."
        sections={SECTIONS}
        cta={{
          heading: "Ready to Shop?",
          text: "Explore our catalog and choose your preferred payment method at checkout.",
          label: "Browse Shop",
          href: "/shop",
          secondaryLabel: "Read FAQs",
          secondaryHref: "/faqs",
        }}
      />
    </StorefrontPageShell>
  );
}
