import OrdersTable from "@/components/admin/AdminOrdersTable";
export default function ProcessingOrdersPage() {
  return <OrdersTable statusFilter="Processing" pageTitle="Processing Orders" />;
}
