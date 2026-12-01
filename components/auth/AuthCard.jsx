export default function AuthCard({ title, subtitle, children }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#fbf6ee] via-[#f6efe6] to-[#efe2d4] px-5 py-12">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl shadow-[#ae7189]/10 sm:p-10">
        <div className="text-center">
          <p className="font-playfair text-2xl uppercase tracking-[0.2em] text-[#ae7189]">
            Storelo
          </p>
          <h1 className="mt-4 font-playfair text-3xl text-[#1f2119]">{title}</h1>
          {subtitle ? (
            <p className="mt-2 text-sm text-[#6b675e]">{subtitle}</p>
          ) : null}
        </div>
        <div className="mt-8">{children}</div>
      </div>
    </div>
  );
}