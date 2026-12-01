"use client";

import React, { useState, useRef } from "react";

const SPOTLIGHT_DATA = {
  Style: {
    tag: "STORELO • SILHOUETTES",
    title: "Modern Tailoring",
    subtitle: "Architectural lines & timeless poise",
    accent: "#C5A880",
  },
  Elegance: {
    tag: "STORELO • HERITAGE",
    title: "Quiet Luxury",
    subtitle: "Crafted in limited seasonal editions",
    accent: "#8C6D53",
  },
  dresses: {
    tag: "01 / STORELO COLLECTION",
    title: "Silk & Linen Dresses",
    subtitle: "42 New Arrivals • From $180",
    accent: "#B08D6A",
  },
  shoes: {
    tag: "02 / STORELO COLLECTION",
    title: "Sculpted Heels & Flats",
    subtitle: "Italian Calfskin • From $240",
    accent: "#9E7B5B",
  },
  bags: {
    tag: "03 / STORELO COLLECTION",
    title: "STORELO Signature Bags",
    subtitle: "Hand-stitched Hardware • From $320",
    accent: "#7A5C43",
  },
};

export default function StoreloHero() {
  const heroRef = useRef(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0, active: false });
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });
  const [activeKeyword, setActiveKeyword] = useState(null);
  const [rippleTrigger, setRippleTrigger] = useState(0);
  const [editorialMode, setEditorialMode] = useState(false);

  // Magnetic button offsets
  const [primaryBtnOffset, setPrimaryBtnOffset] = useState({ x: 0, y: 0 });
  const [secondaryBtnOffset, setSecondaryBtnOffset] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e) => {
    if (!heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setMousePos({ x, y, active: true });

    // 3D Perspective Tilt Calculation for Center Typography
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateY = ((x - centerX) / centerX) * 7; // max 7deg tilt
    const rotateX = -((y - centerY) / centerY) * 7;
    setTilt({ rotateX, rotateY });
  };

  const handleMouseLeave = () => {
    setMousePos((prev) => ({ ...prev, active: false }));
    setTilt({ rotateX: 0, rotateY: 0 });
    setActiveKeyword(null);
  };

  // Magnetic pull effect for buttons
  const handleButtonMove = (e, setter) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const offsetX = (e.clientX - (rect.left + rect.width / 2)) * 0.28;
    const offsetY = (e.clientY - (rect.top + rect.height / 2)) * 0.28;
    setter({ x: offsetX, y: offsetY });
  };

  const renderKineticWord = (word, wordIndex, isItalic = false, spotlightKey = null) => {
    return (
      <span
        key={`${word}-${wordIndex}`}
        onMouseEnter={() => spotlightKey && setActiveKeyword(spotlightKey)}
        onMouseLeave={() => spotlightKey && setActiveKeyword(null)}
        onClick={() => {
          setRippleTrigger((prev) => prev + 1);
          if (spotlightKey) setActiveKeyword(spotlightKey);
        }}
        className={`inline-block cursor-pointer select-none transition-colors duration-300 ${
          isItalic ? "italic font-normal text-[#8C6D53]" : "font-medium text-[#3B2E26]"
        } ${
          spotlightKey
            ? "underline decoration-[#C5A880]/60 decoration-1 underline-offset-8 hover:decoration-[#3B2E26]"
            : ""
        }`}
      >
        {word.split("").map((char, charIdx) => {
          const delay = (wordIndex * 4 + charIdx) * 35;
          return (
            <span
              key={`${charIdx}-${rippleTrigger}`}
              style={{
                animationDelay: `${delay}ms`,
              }}
              className={`inline-block transition-all duration-300 ease-out hover:-translate-y-3.5 hover:scale-115 hover:rotate-6 hover:text-[#9E7B5B] ${
                rippleTrigger > 0 ? "animate-wave" : "animate-entry"
              } ${editorialMode ? "tracking-[0.14em]" : ""}`}
            >
              {char}
            </span>
          );
        })}
      </span>
    );
  };

  return (
    <section
      ref={heroRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative min-h-[85vh] w-full overflow-hidden bg-[#F5EFE6] text-[#3B2E26] flex flex-col items-center justify-center selection:bg-[#3B2E26] selection:text-[#F5EFE6]"
      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", perspective: "1000px" }}
    >
      {/* Google Fonts & Custom Keyframe Animations */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap');

        .font-serif-editorial {
          font-family: 'Playfair Display', Georgia, serif;
        }

        @keyframes waveRipple {
          0%, 100% { transform: translateY(0) scale(1) rotate(0deg); }
          35% { transform: translateY(-18px) scale(1.12) rotate(-4deg); color: #8C6D53; }
          70% { transform: translateY(4px) scale(0.98) rotate(2deg); }
        }

        .animate-wave {
          animation: waveRipple 0.7s cubic-bezier(0.22, 1, 0.36, 1);
        }

        @keyframes charEntrance {
          0% { opacity: 0; transform: translateY(24px) rotateX(-40deg); }
          100% { opacity: 1; transform: translateY(0) rotateX(0deg); }
        }

        .animate-entry {
          animation: charEntrance 0.75s cubic-bezier(0.16, 1, 0.3, 1) both;
        }

        @keyframes slowSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @keyframes reverseSpin {
          from { transform: rotate(360deg); }
          to { transform: rotate(0deg); }
        }

        .animate-slow-spin {
          animation: slowSpin 28s linear infinite;
        }

        .animate-reverse-spin {
          animation: reverseSpin 20s linear infinite;
        }

        @keyframes shimmerSweep {
          0% { transform: translateX(-120%) skewX(-20deg); }
          100% { transform: translateX(220%) skewX(-20deg); }
        }

        .btn-shimmer {
          animation: shimmerSweep 2.6s infinite ease-in-out;
        }

        @keyframes floatOrb {
          0%, 100% { transform: translateY(0px) scale(1); }
          50% { transform: translateY(-14px) scale(1.06); }
        }

        .animate-orb {
          animation: floatOrb 6s ease-in-out infinite;
        }

        @keyframes popCard {
          0% { opacity: 0; transform: translateY(10px) scale(0.94); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }

        .animate-pop-card {
          animation: popCard 0.3s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
      `}</style>

      {/* Interactive Ambient Cursor Glow */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-500"
        style={{
          opacity: mousePos.active ? 1 : 0.45,
          background: `radial-gradient(580px circle at ${mousePos.x}px ${mousePos.y}px, rgba(197, 168, 128, 0.28), transparent 70%)`,
        }}
      />

      {/* Floating Decorative Ambient Orbs */}
      <div className="pointer-events-none absolute top-16 left-12 h-32 w-32 rounded-full bg-[#C5A880]/15 blur-2xl animate-orb" />
      <div
        className="pointer-events-none absolute bottom-16 right-16 h-40 w-40 rounded-full bg-[#8C6D53]/15 blur-2xl animate-orb"
        style={{ animationDelay: "2.5s" }}
      />

      {/* Subtle Editorial Grid Background */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            "linear-gradient(#3B2E26 1px, transparent 1px), linear-gradient(90deg, #3B2E26 1px, transparent 1px)",
          backgroundSize: "64px 64px",
        }}
      />

      {/* Top-Right Floating Controls inside Hero */}
      <div className="absolute top-6 right-6 z-20 flex items-center gap-2.5 md:right-12">
        <div className="hidden sm:flex items-center gap-2 rounded-full bg-white/85 backdrop-blur-md px-3.5 py-1.5 text-xs font-medium text-[#3B2E26] border border-[#3B2E26]/10 shadow-sm">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
          Trending Now
        </div>

        <button
          type="button"
          onClick={() => {
            setEditorialMode(!editorialMode);
            setRippleTrigger((prev) => prev + 1);
          }}
          className={`rounded-full px-4 py-1.5 text-xs font-medium transition-all duration-300 border active:scale-95 ${
            editorialMode
              ? "bg-[#3B2E26] text-[#F5EFE6] border-[#3B2E26] shadow-md"
              : "bg-white/80 text-[#3B2E26] border-[#3B2E26]/15 hover:bg-white hover:shadow-sm"
          }`}
        >
          {editorialMode ? "✦ Editorial Expanded" : "✦ Kinetic Mode"}
        </button>
      </div>

      {/* Custom Magnetic Cursor Follower Pill */}
      {mousePos.active && activeKeyword && (
        <div
          className="pointer-events-none absolute z-50 hidden md:flex items-center gap-2 rounded-full bg-[#3B2E26] px-4 py-1.5 text-[11px] font-medium tracking-[0.2em] text-[#F5EFE6] shadow-xl transition-transform duration-75"
          style={{
            left: `${mousePos.x + 18}px`,
            top: `${mousePos.y + 18}px`,
          }}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[#C5A880] animate-ping" />
          STORELO • {activeKeyword.toUpperCase()}
        </div>
      )}

      {/* Main Centered Hero Content with 3D Interactive Tilt */}
      <div
        className="relative z-10 mx-auto flex max-w-5xl flex-col items-center justify-center px-6 py-16 text-center transition-transform duration-200 ease-out"
        style={{
          transform: `rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`,
          transformStyle: "preserve-3d",
        }}
      >
        {/* Dual Counter-Rotating Luxury Crests Behind Text */}
        <div className="pointer-events-none absolute opacity-15">
          <svg className="h-[380px] w-[380px] md:h-[520px] md:w-[520px] animate-slow-spin" viewBox="0 0 200 200">
            <circle cx="100" cy="100" r="92" fill="none" stroke="#3B2E26" strokeWidth="0.6" strokeDasharray="3 6" />
          </svg>
        </div>
        <div className="pointer-events-none absolute opacity-15">
          <svg className="h-[290px] w-[290px] md:h-[390px] md:w-[390px] animate-reverse-spin" viewBox="0 0 200 200">
            <circle cx="100" cy="100" r="85" fill="none" stroke="#8C6D53" strokeWidth="0.5" strokeDasharray="1 8" />
          </svg>
        </div>

        {/* Season Badge */}
        <div className="mb-7 inline-flex items-center gap-2 rounded-full bg-white/85 px-4 py-1.5 text-[11px] font-semibold tracking-[0.18em] text-[#5C4B40] shadow-sm border border-[#3B2E26]/10 transition-transform duration-300 hover:scale-105">
          <span className="animate-spin" style={{ animationDuration: "8s" }}>✦</span>
          STORELO • 2026 LUXURY EDIT
        </div>

        {/* Interactive 3D Center Headline */}
        <h1 className="font-serif-editorial text-5xl sm:text-6xl md:text-7xl lg:text-[84px] leading-[1.08] tracking-tight">
          <div className="flex flex-wrap items-center justify-center gap-x-4 md:gap-x-6">
            {renderKineticWord("Style", 0, false, "Style")}
            {renderKineticWord("That", 1, false)}
            {renderKineticWord("Speaks,", 2, false)}
          </div>
          <div className="mt-1 flex flex-wrap items-center justify-center gap-x-4 md:gap-x-6">
            {renderKineticWord("Elegance", 3, true, "Elegance")}
            {renderKineticWord("That", 4, false)}
            {renderKineticWord("Lasts.", 5, false)}
          </div>
        </h1>

        {/* Interactive Subtitle */}
        <p className="mt-7 max-w-2xl text-base sm:text-lg leading-relaxed text-[#6E5D52]">
          Discover the perfect blend of fashion and elegance with our curated collection of premium{" "}
          <button
            type="button"
            onMouseEnter={() => setActiveKeyword("dresses")}
            onClick={() => setActiveKeyword("dresses")}
            className="font-semibold text-[#3B2E26] underline decoration-[#C5A880] decoration-2 underline-offset-4 hover:text-[#8C6D53] hover:-translate-y-0.5 inline-block transition-all"
          >
            dresses
          </button>
          ,{" "}
          <button
            type="button"
            onMouseEnter={() => setActiveKeyword("shoes")}
            onClick={() => setActiveKeyword("shoes")}
            className="font-semibold text-[#3B2E26] underline decoration-[#C5A880] decoration-2 underline-offset-4 hover:text-[#8C6D53] hover:-translate-y-0.5 inline-block transition-all"
          >
            shoes
          </button>
          , and{" "}
          <button
            type="button"
            onMouseEnter={() => setActiveKeyword("bags")}
            onClick={() => setActiveKeyword("bags")}
            className="font-semibold text-[#3B2E26] underline decoration-[#C5A880] decoration-2 underline-offset-4 hover:text-[#8C6D53] hover:-translate-y-0.5 inline-block transition-all"
          >
            signature bags
          </button>
          . Express your unique style effortlessly.
        </p>

        {/* Live Floating Spotlight Card */}
        <div className="mt-6 h-16 flex items-center justify-center">
          {activeKeyword && SPOTLIGHT_DATA[activeKeyword] ? (
            <div
              key={activeKeyword}
              className="animate-pop-card flex items-center gap-4 rounded-2xl bg-white/95 backdrop-blur-md px-5 py-2.5 shadow-lg border border-[#3B2E26]/10"
            >
              <div
                className="flex h-9 w-9 items-center justify-center rounded-xl text-xs font-bold text-white shadow-inner"
                style={{ backgroundColor: SPOTLIGHT_DATA[activeKeyword].accent }}
              >
                S
              </div>
              <div className="text-left">
                <p className="text-[10px] font-semibold tracking-[0.18em] text-[#8C6D53]">
                  {SPOTLIGHT_DATA[activeKeyword].tag}
                </p>
                <p className="text-sm font-semibold text-[#3B2E26]">
                  {SPOTLIGHT_DATA[activeKeyword].title}{" "}
                  <span className="font-normal text-[#6E5D52]">
                    — {SPOTLIGHT_DATA[activeKeyword].subtitle}
                  </span>
                </p>
              </div>
            </div>
          ) : (
            <p className="text-xs tracking-[0.15em] uppercase text-[#8C6D53]/80 animate-pulse">
              Hover or click any word above to interact
            </p>
          )}
        </div>

        {/* Center Magnetic & Animated CTA Buttons */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
          {/* Primary Button: Magnetic Pull + Shimmer Sweep + Arrow Slide */}
          <button
            type="button"
            onMouseMove={(e) => handleButtonMove(e, setPrimaryBtnOffset)}
            onMouseLeave={() => setPrimaryBtnOffset({ x: 0, y: 0 })}
            onClick={() => setRippleTrigger((prev) => prev + 1)}
            style={{
              transform: `translate(${primaryBtnOffset.x}px, ${primaryBtnOffset.y}px)`,
            }}
            className="group relative overflow-hidden inline-flex items-center gap-2.5 rounded-full bg-[#3B2E26] px-8 py-4 text-sm font-medium text-[#F5EFE6] shadow-lg shadow-[#3B2E26]/20 transition-all duration-200 ease-out hover:scale-105 hover:shadow-xl hover:bg-[#2A201A] active:scale-95"
          >
            {/* Light Shimmer Effect */}
            <span className="btn-shimmer pointer-events-none absolute inset-0 w-1/2 bg-gradient-to-r from-transparent via-white/20 to-transparent" />
            <span className="relative z-10">Explore Collection</span>
            <span className="relative z-10 inline-block transition-transform duration-300 group-hover:translate-x-2 group-hover:scale-125">
              →
            </span>
          </button>

          {/* Secondary Button: Magnetic Pull + Liquid Fill Hover */}
          <button
            type="button"
            onMouseMove={(e) => handleButtonMove(e, setSecondaryBtnOffset)}
            onMouseLeave={() => setSecondaryBtnOffset({ x: 0, y: 0 })}
            style={{
              transform: `translate(${secondaryBtnOffset.x}px, ${secondaryBtnOffset.y}px)`,
            }}
            className="group relative overflow-hidden rounded-full bg-white/85 px-8 py-4 text-sm font-medium text-[#3B2E26] border border-[#3B2E26]/20 transition-all duration-200 ease-out hover:scale-105 hover:border-[#3B2E26] hover:text-[#F5EFE6] hover:shadow-md active:scale-95"
          >
            {/* Sliding Fill Layer */}
            <span className="absolute inset-0 translate-y-full bg-[#3B2E26] transition-transform duration-300 ease-out group-hover:translate-y-0" />
            <span className="relative z-10 flex items-center gap-2">
              <span>Our Services</span>
              <span className="text-xs opacity-70 transition-transform duration-300 group-hover:rotate-45">↗</span>
            </span>
          </button>
        </div>

        {/* Bottom Trust & STORELO Signature Strip */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-6 text-xs text-[#6E5D52]">
          <span className="flex items-center gap-1.5 transition-transform hover:scale-105">
            <span className="text-[#3B2E26]">✓</span> 100% Original Quality
          </span>
          <span className="flex items-center gap-1.5 transition-transform hover:scale-105">
            <span className="text-[#8C6D53]">★</span> Loved by Fashionistas
          </span>
          <span className="flex items-center gap-2 rounded-full bg-white/85 px-3.5 py-1 border border-[#3B2E26]/10 font-medium text-[#3B2E26] shadow-sm transition-transform hover:scale-105">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#3B2E26] text-[10px] font-bold text-[#F5EFE6]">
              S
            </span>
            STORELO Signature • Exclusive Trendsetters
          </span>
        </div>
      </div>
    </section>
  );
}