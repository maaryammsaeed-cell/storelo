import OrdersTable from "@/components/admin/AdminOrdersTable";
export default function PendingOrdersPage() {
  return <OrdersTable statusFilter="Pending Payment" pageTitle="Pending Orders" />;
}
