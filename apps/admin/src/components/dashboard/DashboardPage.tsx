import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { apiClient } from "../../lib/api";

interface LowStockProduct {
  public_id: string;
  name: string;
  sku?: string | null;
  stock_qty: number;
  price: number;
}

interface DashboardMetrics {
  orders_by_status: Record<string, number>;
  total_revenue: number;
  total_orders: number;
  new_users_last_30_days: number;
  total_users: number;
  low_stock_products: LowStockProduct[];
}

export function DashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchMetrics = async () => {
    setLoading(true);
    try {
      const data = await apiClient<DashboardMetrics>("/admin/dashboard");
      setMetrics(data);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  if (loading) return <div className="py-10 text-center text-gray-400">Loading dashboard...</div>;
  if (!metrics) return <div className="py-10 text-center text-gray-500">Unable to load metrics.</div>;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="mt-1 text-xs text-gray-500">Store performance and inventory alerts.</p>
        </div>
        <button
          type="button"
          onClick={fetchMetrics}
          className="rounded-lg border bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 shadow-sm hover:bg-gray-50"
        >
          Refresh
        </button>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
          <div className="text-xs font-medium text-gray-500">Total Revenue</div>
          <div className="mt-2 text-2xl font-bold">${metrics.total_revenue.toFixed(2)}</div>
        </div>
        <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
          <div className="text-xs font-medium text-gray-500">Total Orders</div>
          <div className="mt-2 text-2xl font-bold">{metrics.total_orders}</div>
        </div>
        <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
          <div className="text-xs font-medium text-gray-500">Total Users</div>
          <div className="mt-2 text-2xl font-bold">{metrics.total_users}</div>
        </div>
        <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
          <div className="text-xs font-medium text-gray-500">New Users (30d)</div>
          <div className="mt-2 text-2xl font-bold">{metrics.new_users_last_30_days}</div>
        </div>
      </div>

      {/* Orders by Status */}
      <div className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold">Orders by Status</h2>
          <Link to="/admin/orders" className="text-xs font-medium text-black underline">
            Manage orders
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {Object.entries(metrics.orders_by_status || {}).map(([status, count]) => (
            <div key={status} className="rounded-lg bg-gray-50 p-3 text-center">
              <div className="text-xs font-medium capitalize text-gray-500">{status}</div>
              <div className="mt-1 text-lg font-bold">{count}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Low Stock Products */}
      <div className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold">Low Stock Alerts</h2>
          <Link to="/admin/products" className="text-xs font-medium text-black underline">
            View all products
          </Link>
        </div>
        {metrics.low_stock_products.length === 0 ? (
          <p className="text-sm text-gray-500">All products have healthy stock levels.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-gray-200 text-left text-xs text-gray-500">
              <tr>
                <th className="py-2">Product</th>
                <th className="py-2">SKU</th>
                <th className="py-2">Price</th>
                <th className="py-2 text-right">Remaining Stock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {metrics.low_stock_products.map((item) => (
                <tr key={item.public_id}>
                  <td className="py-2.5 font-medium">{item.name}</td>
                  <td className="py-2.5 text-gray-500">{item.sku || "—"}</td>
                  <td className="py-2.5">${item.price.toFixed(2)}</td>
                  <td className="py-2.5 text-right font-semibold text-red-600">{item.stock_qty}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
