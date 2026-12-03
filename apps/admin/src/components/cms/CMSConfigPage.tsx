import { useEffect, useState, useCallback } from "react";
import toast from "react-hot-toast";
import { apiClient } from "../../lib/api";

interface StoreSettings {
  public_id: string;
  brand_name: string;
  logo_url?: string | null;
  delivery_charge: number;
  updated_at: string;
}

export function CMSConfigPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [brandName, setBrandName] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [deliveryCharge, setDeliveryCharge] = useState("50");

  const loadSettings = useCallback(async () => {
    try {
      const data = await apiClient<StoreSettings>("/settings");
      setBrandName(data.brand_name || "My Store");
      setLogoUrl(data.logo_url || "");
      setDeliveryCharge(String(data.delivery_charge ?? 50));
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load store settings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const uploaded = await apiClient<{ url: string }>("/media/upload", {
        method: "POST",
        body: fd,
      });
      if (uploaded?.url) {
        setLogoUrl(uploaded.url);
        toast.success("Logo uploaded");
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Logo upload failed");
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiClient<StoreSettings>("/settings", {
        method: "PUT",
        body: JSON.stringify({
          brand_name: brandName.trim(),
          logo_url: logoUrl.trim() || null,
          delivery_charge: parseFloat(deliveryCharge || "0"),
        }),
      });
      toast.success("Store settings updated");
      loadSettings();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="py-10 text-center text-gray-400">Loading...</div>;

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-2 text-2xl font-bold">Store Settings</h1>
      <p className="mb-6 text-sm text-gray-500">
        Configure your storefront brand name, logo, and default delivery charge.
      </p>

      <form onSubmit={handleSave} className="space-y-6 rounded-xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
        <div>
          <label className="mb-1 block text-sm font-medium">Brand Name *</label>
          <input
            type="text"
            required
            value={brandName}
            onChange={(e) => setBrandName(e.target.value)}
            className="input-field"
            placeholder="STOREFRONT"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Store Logo URL</label>
          <div className="flex gap-2">
            <input
              type="url"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              className="input-field flex-1"
              placeholder="https://..."
            />
            <label className="cursor-pointer rounded-lg border border-gray-300 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50">
              {uploadingLogo ? "Uploading..." : "Upload"}
              <input
                type="file"
                accept="image/*"
                onChange={handleLogoUpload}
                disabled={uploadingLogo}
                className="hidden"
              />
            </label>
          </div>
          {logoUrl && (
            <img
              src={logoUrl}
              alt="Logo preview"
              className="mt-3 h-20 rounded-lg border bg-gray-50 object-contain p-2"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
          )}
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Default Delivery Charge</label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={deliveryCharge}
            onChange={(e) => setDeliveryCharge(e.target.value)}
            className="input-field"
          />
        </div>

        <button type="submit" disabled={saving} className="btn-primary w-full">
          {saving ? "Saving..." : "Save Settings"}
        </button>
      </form>
    </div>
  );
}
