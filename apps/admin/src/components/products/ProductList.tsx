import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { apiClient } from "../../lib/api";

interface Product {
  public_id: string;
  name: string;
  slug: string;
  price: number;
  images: string[];
  stock_qty: number;
  category_name?: string | null;
  is_active: boolean;
}

export function ProductList() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadProducts = () => {
    setLoading(true);
    apiClient<Product[]>("/admin/products?page_size=100")
      .then((data) => setProducts(Array.isArray(data) ? data : []))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleToggleActive = async (product: Product) => {
    setBusyId(product.public_id);
    try {
      const updated = await apiClient<{ public_id: string; is_active: boolean }>(
        `/admin/products/${product.public_id}/toggle-active`,
        { method: "PATCH" }
      );
      setProducts((prev) =>
        prev.map((p) =>
          p.public_id === product.public_id ? { ...p, is_active: updated.is_active } : p
        )
      );
      toast.success(
        `"${product.name}" is now ${updated.is_active ? "active" : "inactive"}`
      );
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to toggle status");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (product: Product) => {
    if (!window.confirm(`Deactivate "${product.name}"?`)) return;
    setBusyId(product.public_id);
    try {
      await apiClient(`/admin/products/${product.public_id}`, { method: "DELETE" });
      toast.success(`"${product.name}" deactivated`);
      loadProducts();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to deactivate product");
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <div className="py-10 text-center text-gray-400">Loading...</div>;

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Products</h1>
        <Link to="/admin/products/new" className="btn-primary">
          + New Product
        </Link>
      </div>

      {products.length === 0 ? (
        <div className="rounded-xl bg-white p-12 text-center shadow-sm ring-1 ring-gray-200">
          <p className="text-gray-500">No products yet.</p>
          <Link to="/admin/products/new" className="mt-2 inline-block text-sm font-medium text-black underline">
            Create your first product
          </Link>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-gray-200">
          <table className="w-full text-sm">
            <thead className="border-b border-gray-200 bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Product</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Category</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Price</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Stock</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Status</th>
                <th className="px-4 py-3 text-right font-medium text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {products.map((p) => (
                <tr key={p.public_id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {p.images?.[0] && (
                        <img src={p.images[0]} alt="" className="h-10 w-10 rounded-lg object-cover" />
                      )}
                      <div>
                        <div className="font-medium">{p.name}</div>
                        <div className="text-xs text-gray-400">{p.slug}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{p.category_name || "—"}</td>
                  <td className="px-4 py-3">${Number(p.price).toFixed(2)}</td>
                  <td className="px-4 py-3">{p.stock_qty}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                        p.is_active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      {p.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button
                      type="button"
                      disabled={busyId === p.public_id}
                      onClick={() => handleToggleActive(p)}
                      className="rounded border border-gray-300 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50"
                    >
                      {p.is_active ? "Disable" : "Enable"}
                    </button>
                    {p.is_active && (
                      <button
                        type="button"
                        disabled={busyId === p.public_id}
                        onClick={() => handleDelete(p)}
                        className="rounded border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                      >
                        Deactivate
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
