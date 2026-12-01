import OrdersTable from "@/components/admin/AdminOrdersTable";
export default function ReadyForDeliveryPage() {
  return <OrdersTable statusFilter="Ready for Delivery" pageTitle="Ready for Delivery" />;
}
