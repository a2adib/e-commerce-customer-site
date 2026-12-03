import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { apiClient } from "../../lib/api";

interface Coupon {
  public_id: string;
  code: string;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  min_order_amount: number;
  max_discount_amount?: number | null;
  usage_limit?: number | null;
  used_count: number;
  valid_until?: string | null;
  description?: string | null;
  is_active: boolean;
}

export function CouponListPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    code: "",
    discount_type: "percentage" as "percentage" | "fixed",
    discount_value: "",
    min_order_amount: "0",
    max_discount_amount: "",
    usage_limit: "",
    description: "",
  });

  const loadCoupons = async () => {
    setLoading(true);
    try {
      const data = await apiClient<Coupon[]>("/admin/coupons");
      setCoupons(Array.isArray(data) ? data : []);
    } catch {
      setCoupons([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiClient<Coupon>("/admin/coupons", {
        method: "POST",
        body: JSON.stringify({
          code: form.code.trim().toUpperCase(),
          discount_type: form.discount_type,
          discount_value: parseFloat(form.discount_value),
          min_order_amount: parseFloat(form.min_order_amount || "0"),
          max_discount_amount: form.max_discount_amount
            ? parseFloat(form.max_discount_amount)
            : undefined,
          usage_limit: form.usage_limit ? parseInt(form.usage_limit, 10) : undefined,
          description: form.description.trim() || undefined,
        }),
      });
      toast.success(`Coupon ${form.code.trim().toUpperCase()} created`);
      setForm({
        code: "",
        discount_type: "percentage",
        discount_value: "",
        min_order_amount: "0",
        max_discount_amount: "",
        usage_limit: "",
        description: "",
      });
      loadCoupons();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to create coupon");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (coupon: Coupon) => {
    try {
      await apiClient(`/admin/coupons/${coupon.public_id}/toggle-active`, {
        method: "PATCH",
      });
      toast.success(`Coupon ${coupon.code} updated`);
      loadCoupons();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update coupon");
    }
  };

  const handleDelete = async (coupon: Coupon) => {
    if (!window.confirm(`Delete coupon "${coupon.code}"?`)) return;
    try {
      await apiClient(`/admin/coupons/${coupon.public_id}`, { method: "DELETE" });
      toast.success(`Coupon ${coupon.code} deleted`);
      loadCoupons();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to delete coupon");
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Coupons</h1>
        <p className="mt-1 text-xs text-gray-500">Create and manage promotional discount codes.</p>
      </div>

      {/* Create Coupon Form */}
      <form onSubmit={handleCreate} className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-gray-200 space-y-4">
        <h2 className="text-base font-semibold">New Coupon</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">Code *</label>
            <input
              required
              minLength={2}
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              className="input-field uppercase"
              placeholder="SAVE20"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">Type</label>
            <select
              value={form.discount_type}
              onChange={(e) =>
                setForm({ ...form, discount_type: e.target.value as "percentage" | "fixed" })
              }
              className="input-field"
            >
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Fixed Amount ($)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">Value *</label>
            <input
              required
              type="number"
              step="0.01"
              min="0.01"
              value={form.discount_value}
              onChange={(e) => setForm({ ...form, discount_value: e.target.value })}
              className="input-field"
              placeholder="20"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">Min Order Amount</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={form.min_order_amount}
              onChange={(e) => setForm({ ...form, min_order_amount: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">Max Discount Cap</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={form.max_discount_amount}
              onChange={(e) => setForm({ ...form, max_discount_amount: e.target.value })}
              className="input-field"
              placeholder="Optional"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">Usage Limit</label>
            <input
              type="number"
              min="1"
              value={form.usage_limit}
              onChange={(e) => setForm({ ...form, usage_limit: e.target.value })}
              className="input-field"
              placeholder="Unlimited"
            />
          </div>
        </div>
        <div className="flex items-end gap-4">
          <div className="flex-1">
            <label className="mb-1 block text-xs font-medium text-gray-600">Description</label>
            <input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="input-field"
              placeholder="Optional description"
            />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? "Creating..." : "Create Coupon"}
          </button>
        </div>
      </form>

      {/* Coupons List */}
      <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-gray-200">
        {loading ? (
          <div className="py-10 text-center text-gray-400">Loading coupons...</div>
        ) : coupons.length === 0 ? (
          <div className="py-10 text-center text-gray-500">No coupons created yet.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-gray-200 bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Code</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Discount</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Usage</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Status</th>
                <th className="px-4 py-3 text-right font-medium text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {coupons.map((c) => (
                <tr key={c.public_id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="font-mono font-semibold">{c.code}</div>
                    {c.description && <div className="text-xs text-gray-400">{c.description}</div>}
                  </td>
                  <td className="px-4 py-3">
                    {c.discount_type === "percentage"
                      ? `${c.discount_value}%`
                      : `$${c.discount_value.toFixed(2)}`}
                    {c.min_order_amount > 0 && (
                      <div className="text-xs text-gray-400">Min ${c.min_order_amount}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {c.used_count} / {c.usage_limit ?? "∞"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                        c.is_active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      {c.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => handleToggle(c)}
                      className="rounded border border-gray-300 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100"
                    >
                      {c.is_active ? "Disable" : "Enable"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(c)}
                      className="rounded border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
