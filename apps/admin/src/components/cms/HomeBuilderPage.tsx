import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { apiClient } from "../../lib/api";

type SectionType =
  | "hero_banner"
  | "category_grid"
  | "product_carousel"
  | "promo_banner"
  | "rich_text"
  | "featured_products";

interface HomeSection {
  id: string;
  type: SectionType;
  is_visible: boolean;
  config: Record<string, unknown>;
}

interface HomePageDraft {
  public_id: string;
  status: string;
  sections: HomeSection[];
  updated_at: string;
  published_at?: string | null;
}

const DEFAULT_CONFIGS: Record<SectionType, Record<string, unknown>> = {
  hero_banner: {
    slides: [
      {
        image_url: "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=1200",
        title: "New Season Arrivals",
        subtitle: "Explore the latest collection",
        cta_text: "Shop Now",
        cta_link: "/products",
      },
    ],
    autoplay: true,
    interval_seconds: 5,
  },
  category_grid: {
    title: "Shop by Category",
    category_slugs: [],
    columns: 4,
  },
  product_carousel: {
    title: "Latest Drops",
    source: "latest",
    limit: 8,
  },
  promo_banner: {
    image_url: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1200",
    title: "Limited Offer",
    subtitle: "Use a promo code at checkout",
    link: "/products",
  },
  rich_text: {
    heading: "Our Story",
    body_html_or_markdown: "Crafted for everyday comfort and style.",
  },
  featured_products: {
    title: "Featured Products",
    limit: 8,
  },
};

export function HomeBuilderPage() {
  const [sections, setSections] = useState<HomeSection[]>([]);
  const [configTexts, setConfigTexts] = useState<Record<string, string>>({});
  const [publishedAt, setPublishedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newType, setNewType] = useState<SectionType>("hero_banner");

  const syncState = (draft: HomePageDraft) => {
    const list = Array.isArray(draft.sections) ? draft.sections : [];
    setSections(list);
    const texts: Record<string, string> = {};
    for (const sec of list) {
      texts[sec.id] = JSON.stringify(sec.config, null, 2);
    }
    setConfigTexts(texts);
    setPublishedAt(draft.published_at || null);
  };

  const loadDraft = async () => {
    setLoading(true);
    try {
      const draft = await apiClient<HomePageDraft>("/admin/home");
      syncState(draft);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load home builder");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDraft();
  }, []);

  const handleAddSection = () => {
    const id = `${newType}-${Date.now()}`;
    const config = DEFAULT_CONFIGS[newType];
    const next: HomeSection = { id, type: newType, is_visible: true, config };
    setSections((prev) => [...prev, next]);
    setConfigTexts((prev) => ({ ...prev, [id]: JSON.stringify(config, null, 2) }));
  };

  const handleMove = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= sections.length) return;
    const copy = [...sections];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    setSections(copy);
  };

  const handleRemove = (id: string) => {
    setSections((prev) => prev.filter((s) => s.id !== id));
  };

  const buildPayloadSections = (): HomeSection[] | null => {
    const parsed: HomeSection[] = [];
    for (const sec of sections) {
      try {
        const cfg = JSON.parse(configTexts[sec.id] || "{}");
        parsed.push({ ...sec, config: cfg });
      } catch {
        toast.error(`Invalid JSON in section "${sec.id}"`);
        return null;
      }
    }
    return parsed;
  };

  const handleSaveDraft = async () => {
    const payload = buildPayloadSections();
    if (!payload) return;
    setSaving(true);
    try {
      const draft = await apiClient<HomePageDraft>("/admin/home", {
        method: "PUT",
        body: JSON.stringify({ sections: payload }),
      });
      syncState(draft);
      toast.success("Draft saved");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save draft");
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    const payload = buildPayloadSections();
    if (!payload) return;
    setSaving(true);
    try {
      await apiClient<HomePageDraft>("/admin/home", {
        method: "PUT",
        body: JSON.stringify({ sections: payload }),
      });
      const published = await apiClient<HomePageDraft>("/admin/home/publish", {
        method: "POST",
      });
      syncState(published);
      toast.success("Home page published to storefront!");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to publish");
    } finally {
      setSaving(false);
    }
  };

  const handleDiscard = async () => {
    if (!window.confirm("Discard draft changes and revert to published layout?")) return;
    setSaving(true);
    try {
      const draft = await apiClient<HomePageDraft>("/admin/home/discard", { method: "POST" });
      syncState(draft);
      toast.success("Draft discarded");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to discard draft");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="py-10 text-center text-gray-400">Loading home builder...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Home Page Builder</h1>
          <p className="mt-1 text-xs text-gray-500">
            {publishedAt
              ? `Last published: ${new Date(publishedAt).toLocaleString()}`
              : "Not published yet"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={handleDiscard}
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
          >
            Discard Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveDraft}
            className="rounded-lg border border-black bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-gray-50"
          >
            Save Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handlePublish}
            className="btn-primary text-xs"
          >
            {saving ? "Working..." : "Save & Publish"}
          </button>
        </div>
      </div>

      {/* Add Section Bar */}
      <div className="flex items-center gap-3 rounded-xl bg-white p-4 shadow-sm ring-1 ring-gray-200">
        <select
          value={newType}
          onChange={(e) => setNewType(e.target.value as SectionType)}
          className="input-field max-w-xs"
        >
          <option value="hero_banner">Hero Banner</option>
          <option value="category_grid">Category Grid</option>
          <option value="product_carousel">Product Carousel</option>
          <option value="promo_banner">Promo Banner</option>
          <option value="rich_text">Rich Text</option>
          <option value="featured_products">Featured Products</option>
        </select>
        <button type="button" onClick={handleAddSection} className="btn-primary text-xs">
          + Add Section
        </button>
      </div>

      {/* Sections */}
      {sections.length === 0 ? (
        <div className="rounded-xl bg-white p-10 text-center text-gray-500 shadow-sm ring-1 ring-gray-200">
          No sections yet. Add a section above to build your homepage.
        </div>
      ) : (
        <div className="space-y-4">
          {sections.map((sec, idx) => (
            <div key={sec.id} className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="rounded bg-gray-100 px-2 py-0.5 text-xs font-semibold uppercase">
                    {sec.type}
                  </span>
                  <span className="font-mono text-xs text-gray-400">{sec.id}</span>
                </div>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1.5 text-xs">
                    <input
                      type="checkbox"
                      checked={sec.is_visible}
                      onChange={(e) =>
                        setSections((prev) =>
                          prev.map((s) =>
                            s.id === sec.id ? { ...s, is_visible: e.target.checked } : s
                          )
                        )
                      }
                    />
                    Visible
                  </label>
                  <button
                    type="button"
                    onClick={() => handleMove(idx, -1)}
                    className="rounded border px-2 py-0.5 text-xs hover:bg-gray-50"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMove(idx, 1)}
                    className="rounded border px-2 py-0.5 text-xs hover:bg-gray-50"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(sec.id)}
                    className="rounded border border-red-200 px-2 py-0.5 text-xs text-red-600 hover:bg-red-50"
                  >
                    Remove
                  </button>
                </div>
              </div>
              <textarea
                rows={6}
                value={configTexts[sec.id] ?? "{}"}
                onChange={(e) =>
                  setConfigTexts((prev) => ({ ...prev, [sec.id]: e.target.value }))
                }
                className="w-full rounded-lg border border-gray-200 bg-gray-50 p-3 font-mono text-xs focus:border-black focus:outline-none"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
