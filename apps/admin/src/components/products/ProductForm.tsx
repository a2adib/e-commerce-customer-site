import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { ImageUploadZone, UploadedImage } from "./ImageUploadZone";
import { apiClient, ApiError } from "../../lib/api";

interface Category {
  public_id: string;
  name: string;
}

export function ProductForm() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState({
    name: "",
    description: "",
    price: "",
    compare_at_price: "",
    category_public_id: "",
    stock_qty: "0",
    is_featured: false,
  });

  useEffect(() => {
    apiClient<Category[]>("/admin/categories")
      .then((data) => setCategories(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, []);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? (e.target as HTMLInputElement).checked : value,
    }));
  };

  const handleImageAdd = (files: File[]) => {
    const newImages = files.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
    }));
    setImages((prev) => [...prev, ...newImages]);
  };

  const handleImageRemove = (index: number) => {
    setImages((prev) => {
      URL.revokeObjectURL(prev[index].preview);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.price || !form.category_public_id) {
      toast.error("Name, price, and category are required");
      return;
    }

    setSubmitting(true);
    try {
      const uploadedUrls: string[] = [];
      for (const img of images) {
        const fd = new FormData();
        fd.append("file", img.file);
        const res = await apiClient<{ url: string }>("/admin/products/upload-image", {
          method: "POST",
          body: fd,
        });
        if (res?.url) uploadedUrls.push(res.url);
      }

      const payload = {
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        price: parseFloat(form.price),
        compare_at_price: form.compare_at_price
          ? parseFloat(form.compare_at_price)
          : undefined,
        category_public_id: form.category_public_id,
        stock_qty: parseInt(form.stock_qty || "0", 10),
        is_featured: form.is_featured,
        images: uploadedUrls,
      };

      const product = await apiClient<{ name: string }>("/admin/products", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      toast.success(`"${product.name}" created!`);
      navigate("/admin/products");
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 400) {
        toast.error(err.detail);
      } else {
        const msg = err instanceof Error ? err.message : "Failed to create product";
        toast.error(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-2xl font-bold">New Product</h1>
        <button
          type="button"
          onClick={() => navigate("/admin/products")}
          className="text-sm text-gray-500 hover:text-gray-700"
        >
          Cancel
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 rounded-xl bg-white p-8 shadow-sm ring-1 ring-gray-200">
        <div>
          <label className="mb-1 block text-sm font-medium">Name *</label>
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            required
            className="input-field"
            placeholder="Product name"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Description</label>
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            rows={4}
            className="input-field resize-y"
            placeholder="Product description"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Price *</label>
            <input
              name="price"
              type="number"
              step="0.01"
              min="0"
              value={form.price}
              onChange={handleChange}
              required
              className="input-field"
              placeholder="0.00"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Compare At Price</label>
            <input
              name="compare_at_price"
              type="number"
              step="0.01"
              min="0"
              value={form.compare_at_price}
              onChange={handleChange}
              className="input-field"
              placeholder="0.00"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Category *</label>
            <select
              name="category_public_id"
              value={form.category_public_id}
              onChange={handleChange}
              required
              className="input-field"
            >
              <option value="">Select category</option>
              {categories.map((cat) => (
                <option key={cat.public_id} value={cat.public_id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Stock Quantity</label>
            <input
              name="stock_qty"
              type="number"
              min="0"
              value={form.stock_qty}
              onChange={handleChange}
              className="input-field"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="is_featured"
            checked={form.is_featured}
            onChange={handleChange}
            className="h-4 w-4 rounded border-gray-300"
          />
          Featured product
        </label>

        <div>
          <label className="mb-1 block text-sm font-medium">Images</label>
          <ImageUploadZone images={images} onAdd={handleImageAdd} onRemove={handleImageRemove} />
        </div>

        <button type="submit" disabled={submitting} className="btn-primary w-full">
          {submitting ? "Creating product..." : "Create Product"}
        </button>
      </form>
    </div>
  );
}
