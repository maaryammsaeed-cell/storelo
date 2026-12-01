import OrdersTable from "@/components/admin/AdminOrdersTable";
export default function OnTheWayPage() {
  return <OrdersTable statusFilter="Shipped" pageTitle="Items On The Way" />;
}
