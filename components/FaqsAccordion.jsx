"use client";

import { useState } from "react";

const FAQ_CATEGORIES = [
  {
    title: "My Account",
    questions: [
      {
        q: "1. Is an account necessary for placing an order?",
        intro:
          "No, you can checkout as a guest. However, creating a Storelo account will enhance your shopping experience.",
        bullets: [
          "You can save your shipping and billing information to ensure a faster checkout process.",
          "You can track your orders and review your complete order history.",
          "You can save your favorite dresses, shoes, and bags to your wishlist.",
        ],
      },
      {
        q: "2. How do I make an account?",
        intro: "To create your Storelo Online Account, follow these simple instructions:",
        bullets: [
          "For desktop users: Click on the Account icon on the top right. Next, click on \"Sign Up\" and enter your details to register.",
          "For mobile users: Open the Account icon in the header, choose \"Create Account\", and complete the quick email verification.",
        ],
        note: "Please create your account using a valid and active email address as all order processing updates and confirmations will be sent to your registered email.",
      },
      {
        q: "3. What if I forget my password?",
        intro:
          "You can reset your password by clicking on \"Forgot your password?\" on the Sign In page. Enter your Email Address to receive a verification code and sign in using your new password.",
      },
    ],
  },
  {
    title: "Orders & Tracking",
    questions: [
      {
        q: "1. How can I track my Storelo order?",
        intro:
          "Once your order is placed, you can monitor every step directly from your Storelo account:",
        bullets: [
          "Sign in and visit Account → My Orders to see live status updates (Pending, Confirmed, Processing, Ready for Delivery, On the Way, Delivered).",
          "You will also receive email updates whenever your order moves to the next stage.",
        ],
      },
      {
        q: "2. Can I cancel or modify my order after placing it?",
        intro:
          "Orders can be cancelled directly from your Account → Orders page while they are still in Pending status. Once an order moves into Processing or Dispatch, please reach out to us immediately via our Contact Us page.",
      },
    ],
  },
  {
    title: "Payments & Checkout",
    questions: [
      {
        q: "1. Which payment methods are accepted on Storelo?",
        intro: "Storelo supports convenient and secure payment options:",
        bullets: [
          "Credit and Debit Cards (Visa and Mastercard).",
          "Cash on Delivery (COD) on eligible nationwide orders.",
        ],
      },
      {
        q: "2. Is my payment information secure?",
        intro:
          "Yes. All card transactions are processed through encrypted payment gateways, and Storelo never stores your full card details on our servers.",
      },
    ],
  },
  {
    title: "Exchanges & Returns",
    questions: [
      {
        q: "1. What is Storelo's Exchange & Return Policy?",
        intro:
          "You may request an exchange or return within 14 days of receiving your order, provided the items meet our condition requirements:",
        bullets: [
          "Items must be unused, unworn, unwashed, and in their original packaging with all tags intact.",
          "Shoes and bags must include their original dust bags or boxes without scuff marks.",
          "Sale or clearance items may only be exchanged for size availability or manufacturing defects.",
        ],
      },
      {
        q: "2. How do I request a return or exchange?",
        intro:
          "Visit our Contact Us page and submit a request with your Order Number, item name, and reason for exchange/return. Our customer care team will arrange pickup or guide you to the nearest Storelo store.",
      },
    ],
  },
  {
    title: "Shipping & Delivery",
    questions: [
      {
        q: "1. How long does delivery take?",
        intro:
          "Standard delivery takes 2–4 business days in major cities and 4–6 business days for remote areas across Pakistan. International and express timelines are displayed at checkout.",
      },
      {
        q: "2. What are the shipping charges?",
        intro:
          "Standard shipping fees are calculated at checkout, while qualifying orders above our free-shipping threshold enjoy complimentary delivery.",
      },
    ],
  },
];

export default function FaqsAccordion() {
  const [openCategories, setOpenCategories] = useState(() => new Set([0]));

  function toggleCategory(index) {
    setOpenCategories((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  }

  return (
    <div className="mx-auto max-w-5xl px-5 py-12 sm:px-8">
      <h1 className="text-center text-2xl font-medium tracking-wide text-[#222222]">
        FAQs
      </h1>

      <div className="mt-8 space-y-5">
        {FAQ_CATEGORIES.map((category, idx) => {
          const isOpen = openCategories.has(idx);

          return (
            <div key={category.title} className="w-full">
              <button
                type="button"
                onClick={() => toggleCategory(idx)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between bg-[#f4f4f4] pl-5 text-left transition hover:bg-[#ededed]"
              >
                <span className="py-3 text-sm font-medium text-[#222222]">
                  {category.title}
                </span>
                <span
                  className="flex h-11 w-11 shrink-0 items-center justify-center bg-black text-lg font-light text-white"
                  aria-hidden="true"
                >
                  {isOpen ? "−" : "+"}
                </span>
              </button>

              {isOpen ? (
                <div className="space-y-6 border border-t-0 border-[#e6e6e6] bg-white px-5 py-6 sm:px-7">
                  {category.questions.map((item) => (
                    <div key={item.q} className="text-sm leading-6 text-[#4a4a4a]">
                      <h2 className="font-semibold text-[#1f2119]">{item.q}</h2>
                      <p className="mt-1.5">{item.intro}</p>

                      {item.bullets?.length ? (
                        <ul className="mt-2 space-y-1 pl-1 text-[#4a4a4a]">
                          {item.bullets.map((bullet, bIdx) => (
                            <li key={bIdx} className="flex items-start gap-2">
                              <span className="select-none text-[#222222]">.</span>
                              <span>{bullet}</span>
                            </li>
                          ))}
                        </ul>
                      ) : null}

                      {item.note ? (
                        <p className="mt-3 text-[#4a4a4a]">{item.note}</p>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
