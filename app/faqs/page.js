import StorefrontPageShell from "@/components/StorefrontPageShell";
import FaqsAccordion from "@/components/FaqsAccordion";

export const instant = false;

export const metadata = {
  title: "FAQs — Storelo",
  description: "Frequently asked questions about Storelo accounts, orders, payments, shipping, and exchanges.",
};

export default function FaqsPage() {
  return (
    <StorefrontPageShell>
      <FaqsAccordion />
    </StorefrontPageShell>
  );
}
