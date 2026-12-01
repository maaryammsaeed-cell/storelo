import OrdersTable from "@/components/admin/AdminOrdersTable";
export default function ConfirmedOrdersPage() {
  return <OrdersTable statusFilter="Confirmed" pageTitle="Confirmed Orders" />;
}
