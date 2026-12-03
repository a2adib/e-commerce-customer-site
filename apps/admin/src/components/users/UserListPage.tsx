import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { apiClient } from "../../lib/api";

interface AdminUser {
  public_id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: string;
  is_active: boolean;
  created_at: string;
}

interface AdminUserDetail extends AdminUser {
  orders_count: number;
  total_spent: number;
  recent_orders: {
    public_id: string;
    order_number: string;
    status: string;
    total: number;
    created_at: string;
  }[];
}

export function UserListPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<AdminUserDetail | null>(null);

  const loadUsers = async (query = search) => {
    setLoading(true);
    try {
      const qs = query.trim() ? `?search=${encodeURIComponent(query.trim())}` : "";
      const data = await apiClient<AdminUser[]>(`/admin/users${qs}`);
      setUsers(Array.isArray(data) ? data : []);
    } catch {
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers("");
  }, []);

  const handleSelect = async (publicId: string) => {
    try {
      const detail = await apiClient<AdminUserDetail>(`/admin/users/${publicId}`);
      setSelected(detail);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load user details");
    }
  };

  const handleToggleActive = async (user: AdminUser) => {
    try {
      await apiClient(`/admin/users/${user.public_id}`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: !user.is_active }),
      });
      toast.success(`User ${user.is_active ? "deactivated" : "activated"}`);
      loadUsers();
      if (selected?.public_id === user.public_id) {
        handleSelect(user.public_id);
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update user");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Users</h1>
          <p className="mt-1 text-xs text-gray-500">View customer accounts, spend, and active status.</p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadUsers(search);
          }}
          className="flex gap-2"
        >
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, phone..."
            className="input-field w-64"
          />
          <button type="submit" className="btn-primary">
            Search
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-gray-200">
          {loading ? (
            <div className="py-10 text-center text-gray-400">Loading users...</div>
          ) : users.length === 0 ? (
            <div className="py-10 text-center text-gray-500">No users found.</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="border-b border-gray-200 bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left font-medium text-gray-500">User</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-500">Role</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-500">Status</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {users.map((u) => (
                  <tr key={u.public_id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleSelect(u.public_id)}
                        className="text-left hover:underline"
                      >
                        <div className="font-medium">{u.name}</div>
                        <div className="text-xs text-gray-400">{u.email}</div>
                      </button>
                    </td>
                    <td className="px-4 py-3 capitalize text-gray-600">{u.role}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                          u.is_active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {u.is_active ? "Active" : "Disabled"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(u)}
                        className="rounded border border-gray-300 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100"
                      >
                        {u.is_active ? "Disable" : "Enable"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* User Details Sidebar */}
        <div className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
          {!selected ? (
            <p className="text-sm text-gray-400">Select a user to view spend & order history.</p>
          ) : (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-bold">{selected.name}</h2>
                <p className="text-xs text-gray-500">{selected.email}</p>
                {selected.phone && <p className="text-xs text-gray-500">{selected.phone}</p>}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-gray-50 p-3">
                  <div className="text-xs text-gray-500">Orders</div>
                  <div className="text-lg font-bold">{selected.orders_count}</div>
                </div>
                <div className="rounded-lg bg-gray-50 p-3">
                  <div className="text-xs text-gray-500">Total Spent</div>
                  <div className="text-lg font-bold">${selected.total_spent.toFixed(2)}</div>
                </div>
              </div>
              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Recent Orders
                </h3>
                {selected.recent_orders.length === 0 ? (
                  <p className="text-xs text-gray-400">No orders yet.</p>
                ) : (
                  <ul className="space-y-2 text-xs">
                    {selected.recent_orders.map((o) => (
                      <li key={o.public_id} className="flex items-center justify-between rounded border p-2">
                        <div>
                          <div className="font-mono font-semibold">{o.order_number}</div>
                          <div className="capitalize text-gray-500">{o.status}</div>
                        </div>
                        <div className="font-semibold">${o.total.toFixed(2)}</div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
