import StorefrontPageShell from "@/components/StorefrontPageShell";
import InfoPageLayout from "@/components/InfoPageLayout";

export const instant = false;

export const metadata = {
  title: "Privacy Policy — Storelo",
  description: "How Storelo collects, protects, and uses your personal and order information.",
};

const SECTIONS = [
  {
    heading: "Information We Collect",
    paragraphs: [
      "When you browse, register an account, place an order, or subscribe to our mailing list on Storelo, we collect only the information needed to deliver a smooth shopping experience.",
    ],
    items: [
      "Account & contact details such as your name, email address, and phone number.",
      "Shipping and billing addresses saved to fulfill your deliveries.",
      "Order history and customer support inquiries submitted via our Contact Us page.",
    ],
  },
  {
    heading: "How We Use & Protect Your Data",
    items: [
      "Processing orders, verifying payments, and coordinating deliveries.",
      "Sending essential order confirmations, OTP verifications, and mailing list updates if you subscribed.",
      "We never sell or rent your personal contact information to third-party marketers.",
    ],
  },
  {
    heading: "Your Privacy Rights",
    paragraphs: [
      "You can update your profile details and saved addresses anytime inside your Storelo Account, or contact our support team to request updates or removal of your contact records.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <StorefrontPageShell>
      <InfoPageLayout
        eyebrow="Legal & Trust"
        title="Privacy Policy"
        subtitle="Your trust matters to us. Here is how Storelo safeguards your personal details."
        sections={SECTIONS}
        cta={{
          heading: "Questions About Your Data?",
          text: "Reach out to our team if you have any privacy-related questions.",
          label: "Contact Us",
          href: "/contact-us",
        }}
      />
    </StorefrontPageShell>
  );
}
