// Server start hote hi background sweepers chalao.
// Isse expired cart reservations aur expired payment holds bina kisi request ke khud release ho jate hain.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (globalThis.__storeloReserveSweeper) return;

  const { releaseExpiredReservations } = await import("@/lib/reserve");
  const { releaseExpiredPayments } = await import("@/lib/payments");

  async function sweepReservations() {
    try {
      await releaseExpiredReservations();
    } catch (error) {
      console.error("Reservation sweep failed:", error);
    }
  }

  async function sweepPayments() {
    try {
      const { released } = await releaseExpiredPayments();
      if (released) {
        console.log(`Expired payments released: ${released}`);
      }
    } catch (error) {
      console.error("Payment expire sweep failed:", error);
    }
  }

  // Start par ek dafa chalao — taake server band hone ke doran expired
  // payments bhi saaf ho jayein.
  sweepReservations();
  sweepPayments();

  globalThis.__storeloReserveSweeper = setInterval(sweepReservations, 5000);
  globalThis.__storeloPaymentSweeper = setInterval(sweepPayments, 60000);
}
