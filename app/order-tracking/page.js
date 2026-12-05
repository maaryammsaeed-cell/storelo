import StorefrontPageShell from "@/components/StorefrontPageShell";
import InfoPageLayout from "@/components/InfoPageLayout";

export const instant = false;

export const metadata = {
  title: "Order Tracking — Storelo",
  description: "Learn how to track your Storelo order status from checkout to doorstep delivery.",
};

const SECTIONS = [
  {
    heading: "How to Track Your Order",
    paragraphs: [
      "Every Storelo order moves through clear, transparent fulfillment stages so you always know where your dresses, shoes, bags, or everyday essentials are.",
    ],
    items: [
      {
        label: "Registered Customers",
        detail: "Sign in to your Storelo account and open Account → My Orders to view live order status and delivery updates.",
      },
      {
        label: "Email Notifications",
        detail: "Order confirmation and status updates are sent directly to the email address used at checkout.",
      },
      {
        label: "Order Support",
        detail: "If your shipment is delayed beyond the estimated delivery window, share your Order ID through our Contact Us form.",
      },
    ],
  },
  {
    heading: "Order Fulfillment Stages",
    items: [
      { label: "Pending", detail: "Your order has been received and is awaiting confirmation." },
      { label: "Confirmed", detail: "Payment or Cash on Delivery details are verified and stock is reserved." },
      { label: "Processing", detail: "Your items are being picked, quality-checked, and carefully packed." },
      { label: "Ready for Delivery", detail: "Your parcel is sealed and handed over to our delivery partner." },
      { label: "On the Way", detail: "Our courier or rider is en route to your shipping address." },
      { label: "Delivered", detail: "Your Storelo package has arrived safely at your doorstep." },
    ],
  },
];

export default function OrderTrackingPage() {
  return (
    <StorefrontPageShell>
      <InfoPageLayout
        eyebrow="Customer Care"
        title="Order Tracking"
        subtitle="Stay updated on your Storelo delivery at every step from confirmation to doorstep arrival."
        sections={SECTIONS}
        cta={{
          heading: "Check Your Recent Orders",
          text: "Sign in to view your live order timeline or contact our support team for assistance.",
          label: "View My Orders",
          href: "/account/orders",
          secondaryLabel: "Contact Us",
          secondaryHref: "/contact-us",
        }}
      />
    </StorefrontPageShell>
  );
}
