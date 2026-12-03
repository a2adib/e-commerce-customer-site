import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { apiClient } from "../../lib/api";

interface ProductOption {
  public_id: string;
  name: string;
  slug: string;
}

interface Review {
  public_id: string;
  user_name: string;
  rating: number;
  title?: string | null;
  comment: string;
  is_verified_purchase: boolean;
  created_at: string;
}

interface ReviewsSummary {
  avg_rating: number;
  total_reviews: number;
  reviews: Review[];
}

export function ReviewsPage() {
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [selectedSlug, setSelectedSlug] = useState("");
  const [summary, setSummary] = useState<ReviewsSummary | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiClient<ProductOption[]>("/admin/products?page_size=100")
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        setProducts(list);
        if (list[0]) setSelectedSlug(list[0].slug);
      })
      .catch(() => {});
  }, []);

  const loadReviews = async (slug: string) => {
    if (!slug) return;
    setLoading(true);
    try {
      const data = await apiClient<ReviewsSummary>(`/products/${slug}/reviews`);
      setSummary(data);
    } catch {
      setSummary(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedSlug) loadReviews(selectedSlug);
  }, [selectedSlug]);

  const handleDelete = async (reviewId: string) => {
    if (!window.confirm("Remove this review?")) return;
    try {
      await apiClient(`/admin/reviews/${reviewId}`, { method: "DELETE" });
      toast.success("Review removed");
      loadReviews(selectedSlug);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to remove review");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Reviews Moderation</h1>
        <p className="mt-1 text-xs text-gray-500">Inspect and remove customer reviews by product.</p>
      </div>

      <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-gray-200">
        <label className="mb-1 block text-xs font-medium text-gray-600">Select Product</label>
        <select
          value={selectedSlug}
          onChange={(e) => setSelectedSlug(e.target.value)}
          className="input-field max-w-md"
        >
          {products.map((p) => (
            <option key={p.public_id} value={p.slug}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="py-10 text-center text-gray-400">Loading reviews...</div>
      ) : !summary || summary.reviews.length === 0 ? (
        <div className="rounded-xl bg-white p-10 text-center text-gray-500 shadow-sm ring-1 ring-gray-200">
          No reviews for this product yet.
        </div>
      ) : (
        <div className="space-y-3">
          <div className="text-sm text-gray-600">
            Average rating: <strong>{summary.avg_rating.toFixed(1)}</strong> ({summary.total_reviews} reviews)
          </div>
          {summary.reviews.map((rev) => (
            <div key={rev.public_id} className="flex items-start justify-between rounded-xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{rev.user_name}</span>
                  <span className="text-xs text-amber-600">{"★".repeat(rev.rating)}</span>
                  {rev.is_verified_purchase && (
                    <span className="rounded bg-green-100 px-1.5 py-0.5 text-[10px] font-medium text-green-700">
                      Verified
                    </span>
                  )}
                </div>
                {rev.title && <div className="mt-1 font-medium text-sm">{rev.title}</div>}
                <p className="mt-1 text-sm text-gray-600">{rev.comment}</p>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(rev.public_id)}
                className="rounded border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
