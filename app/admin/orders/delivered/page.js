import OrdersTable from "@/components/admin/AdminOrdersTable";
export default function DeliveredOrdersPage() {
  return <OrdersTable statusFilter="Delivered" pageTitle="Delivered Orders" />;
}
