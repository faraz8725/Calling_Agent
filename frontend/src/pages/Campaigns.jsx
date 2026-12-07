/*
import { useEffect, useState, useCallback } from "react";
import API from "../config/api";
import "../styles/Campaigns.css";

const emptyCampaign = {
  name: "",
  brand: "",
  description: "",
  status: "active",
};

const emptyProduct = {
  modelName: "",
  brand: "",
  variant: "",
  approximatePrice: "",
  fuelType: "",
  transmission: "",
  mileage: "",
  engine: "",
  features: "",
  description: "",
};

const emptyLocation = {
  showroomName: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
  contactNumber: "",
};

function Campaigns() {
  const [campaigns, setCampaigns] = useState([]);
  const [selectedCampaign, setSelectedCampaign] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [campaignForm, setCampaignForm] = useState(emptyCampaign);
  const [productForm, setProductForm] = useState(emptyProduct);
  const [locationForm, setLocationForm] = useState(emptyLocation);

  const [showCampaignForm, setShowCampaignForm] = useState(false);
  const [showProductForm, setShowProductForm] = useState(false);
  const [showLocationForm, setShowLocationForm] = useState(false);

  const [editingProductId, setEditingProductId] = useState(null);
  const [editingLocationId, setEditingLocationId] = useState(null);

  // Read the current admin token for every API request.
  const request = useCallback(async (endpoint, options = {}) => {
    const token = localStorage.getItem("call_china_admin_token");

    const response = await fetch(`${API}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || "Something went wrong.");
    }

    return data;
  }, []);

  // Load campaigns from backend.
  const loadCampaigns = useCallback(
    async (preferredId = null) => {
      try {
        setLoading(true);
        setError("");

        const data = await request("/campaigns");

        // Supports both direct arrays and { success, campaigns } responses.
        const campaignList = Array.isArray(data)
          ? data
          : Array.isArray(data.campaigns)
          ? data.campaigns
          : [];

        setCampaigns(campaignList);

        const targetId = preferredId || selectedCampaign?._id;

        const selected =
          campaignList.find(
            (item) => String(item._id) === String(targetId)
          ) || campaignList[0] || null;

        setSelectedCampaign(selected);
      } catch (err) {
        setError(err.message || "Unable to load campaigns.");
      } finally {
        setLoading(false);
      }
    },
    [request, selectedCampaign?._id]
  );

  useEffect(() => {
    loadCampaigns();
  }, [loadCampaigns]);

  // Campaign actions
  const openCreateCampaign = () => {
    setCampaignForm({ ...emptyCampaign });
    setShowCampaignForm(true);
  };

  const openEditCampaign = () => {
    if (!selectedCampaign) return;

    setCampaignForm({
      _id: selectedCampaign._id,
      name: selectedCampaign.name || "",
      brand: selectedCampaign.brand || "",
      description: selectedCampaign.description || "",
      status: selectedCampaign.status || "active",
    });

    setShowCampaignForm(true);
  };

  const saveCampaign = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);

      const isEditing = Boolean(campaignForm._id);

      const endpoint = isEditing
        ? `/campaigns/${campaignForm._id}`
        : "/campaigns";

      const data = await request(endpoint, {
        method: isEditing ? "PATCH" : "POST",
        body: JSON.stringify({
          name: campaignForm.name,
          brand: campaignForm.brand,
          description: campaignForm.description,
          status: campaignForm.status,
        }),
      });

      const savedId =
        data.campaign?._id || data._id || campaignForm._id || null;

      setShowCampaignForm(false);
      setCampaignForm({ ...emptyCampaign });

      await loadCampaigns(savedId);
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteCampaign = async () => {
    if (!selectedCampaign) return;

    if (
      !window.confirm(
        `Delete campaign "${selectedCampaign.name}"? This will also delete its products and locations.`
      )
    ) {
      return;
    }

    try {
      await request(`/campaigns/${selectedCampaign._id}`, {
        method: "DELETE",
      });

      setSelectedCampaign(null);
      await loadCampaigns();
    } catch (err) {
      alert(err.message);
    }
  };

  // Product actions
  const openAddProduct = () => {
    setEditingProductId(null);
    setProductForm({ ...emptyProduct });
    setShowProductForm(true);
  };

  const openEditProduct = (product) => {
    setEditingProductId(product._id);

    setProductForm({
      modelName: product.modelName || "",
      brand: product.brand || "",
      variant: product.variant || "",
      approximatePrice: product.approximatePrice || "",
      fuelType: product.fuelType || "",
      transmission: product.transmission || "",
      mileage: product.mileage || "",
      engine: product.engine || "",
      features: Array.isArray(product.features)
        ? product.features.join(", ")
        : "",
      description: product.description || "",
    });

    setShowProductForm(true);
  };

  const saveProduct = async (e) => {
    e.preventDefault();

    if (!selectedCampaign) return;

    try {
      setSaving(true);

      const payload = {
        ...productForm,
        features: productForm.features
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      };

      const editing = Boolean(editingProductId);

      const endpoint = editing
        ? `/campaigns/${selectedCampaign._id}/products/${editingProductId}`
        : `/campaigns/${selectedCampaign._id}/products`;

      await request(endpoint, {
        method: editing ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      });

      const campaignId = selectedCampaign._id;

      setShowProductForm(false);
      setProductForm({ ...emptyProduct });
      setEditingProductId(null);

      await loadCampaigns(campaignId);
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteProduct = async (productId) => {
    if (!selectedCampaign) return;
    if (!window.confirm("Delete this car model?")) return;

    try {
      const campaignId = selectedCampaign._id;

      await request(
        `/campaigns/${campaignId}/products/${productId}`,
        { method: "DELETE" }
      );

      await loadCampaigns(campaignId);
    } catch (err) {
      alert(err.message);
    }
  };

  // Showroom location actions
  const openAddLocation = () => {
    setEditingLocationId(null);
    setLocationForm({ ...emptyLocation });
    setShowLocationForm(true);
  };

  const openEditLocation = (location) => {
    setEditingLocationId(location._id);

    setLocationForm({
      showroomName: location.showroomName || "",
      address: location.address || "",
      city: location.city || "",
      state: location.state || "",
      pincode: location.pincode || "",
      contactNumber: location.contactNumber || "",
    });

    setShowLocationForm(true);
  };

  const saveLocation = async (e) => {
    e.preventDefault();

    if (!selectedCampaign) return;

    try {
      setSaving(true);

      const editing = Boolean(editingLocationId);

      const endpoint = editing
        ? `/campaigns/${selectedCampaign._id}/locations/${editingLocationId}`
        : `/campaigns/${selectedCampaign._id}/locations`;

      await request(endpoint, {
        method: editing ? "PATCH" : "POST",
        body: JSON.stringify(locationForm),
      });

      const campaignId = selectedCampaign._id;

      setShowLocationForm(false);
      setLocationForm({ ...emptyLocation });
      setEditingLocationId(null);

      await loadCampaigns(campaignId);
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteLocation = async (locationId) => {
    if (!selectedCampaign) return;
    if (!window.confirm("Delete this showroom location?")) return;

    try {
      const campaignId = selectedCampaign._id;

      await request(
        `/campaigns/${campaignId}/locations/${locationId}`,
        { method: "DELETE" }
      );

      await loadCampaigns(campaignId);
    } catch (err) {
      alert(err.message);
    }
  };

  // Form handlers
  const updateCampaignField = (e) => {
    const { name, value } = e.target;
    setCampaignForm((prev) => ({ ...prev, [name]: value }));
  };

  const updateProductField = (e) => {
    const { name, value } = e.target;
    setProductForm((prev) => ({ ...prev, [name]: value }));
  };

  const updateLocationField = (e) => {
    const { name, value } = e.target;
    setLocationForm((prev) => ({ ...prev, [name]: value }));
  };

  if (loading) {
    return <div className="campaign-loading">Loading campaigns...</div>;
  }

  return (
    <div className="campaign-page">
      <div className="campaign-header">
        <div>
          <h1>Campaign Management</h1>
          <p>Manage your automotive campaigns, car models and showrooms.</p>
        </div>

        <button
          className="campaign-primary-btn"
          onClick={openCreateCampaign}
        >
          + Create Campaign
        </button>
      </div>

      {error && <div className="campaign-error">{error}</div>}

      <div className="campaign-layout">
        <aside className="campaign-list-panel">
          <div className="campaign-list-heading">
            <h3>All Campaigns</h3>
            <span>{campaigns.length}</span>
          </div>

          {campaigns.length === 0 ? (
            <div className="campaign-empty-small">
              No campaigns created yet.
            </div>
          ) : (
            campaigns.map((campaign) => (
              <button
                key={campaign._id}
                className={`campaign-list-item ${
                  selectedCampaign?._id === campaign._id ? "selected" : ""
                }`}
                onClick={() => setSelectedCampaign(campaign)}
              >
                <div className="campaign-list-item-top">
                  <strong>{campaign.name}</strong>
                  <span className={`campaign-status ${campaign.status}`}>
                    {campaign.status}
                  </span>
                </div>

                <small>{campaign.brand || "Automotive Campaign"}</small>

                <div className="campaign-list-meta">
                  <span>{campaign.products?.length || 0} cars</span>
                  <span>{campaign.locations?.length || 0} showrooms</span>
                </div>
              </button>
            ))
          )}
        </aside>

        <section className="campaign-detail-panel">
          {!selectedCampaign ? (
            <div className="campaign-empty">
              <div className="campaign-empty-icon">🚘</div>
              <h2>No campaign selected</h2>
              <p>Create a campaign to start adding car models and showrooms.</p>

              <button
                className="campaign-primary-btn"
                onClick={openCreateCampaign}
              >
                Create Your First Campaign
              </button>
            </div>
          ) : (
            <>
              <div className="campaign-detail-header">
                <div>
                  <span className="campaign-eyebrow">CAMPAIGN DETAILS</span>
                  <h2>{selectedCampaign.name}</h2>
                  <p>
                    {selectedCampaign.description || "No description added."}
                  </p>
                </div>

                <div className="campaign-actions">
                  <button
                    className="campaign-secondary-btn"
                    onClick={openEditCampaign}
                  >
                    Edit
                  </button>

                  <button
                    className="campaign-danger-btn"
                    onClick={deleteCampaign}
                  >
                    Delete
                  </button>
                </div>
              </div>

              <div className="campaign-stats">
                <div className="campaign-stat-card">
                  <span>Total Cars</span>
                  <strong>{selectedCampaign.products?.length || 0}</strong>
                </div>

                <div className="campaign-stat-card">
                  <span>Showroom Locations</span>
                  <strong>{selectedCampaign.locations?.length || 0}</strong>
                </div>

                <div className="campaign-stat-card">
                  <span>Status</span>
                  <strong className="campaign-stat-status">
                    {selectedCampaign.status}
                  </strong>
                </div>
              </div>

              <div className="campaign-section">
                <div className="campaign-section-header">
                  <div>
                    <h3>Car Models</h3>
                    <p>Cars that your AI agent can discuss with customers.</p>
                  </div>

                  <button
                    className="campaign-primary-btn"
                    onClick={openAddProduct}
                  >
                    + Add Car
                  </button>
                </div>

                {selectedCampaign.products?.length ? (
                  <div className="campaign-product-grid">
                    {selectedCampaign.products.map((product) => (
                      <div className="campaign-product-card" key={product._id}>
                        <div className="campaign-product-top">
                          <div className="campaign-car-icon">🚘</div>

                          <div className="campaign-actions">
                            <button
                              className="campaign-icon-btn"
                              onClick={() => openEditProduct(product)}
                            >
                              Edit
                            </button>

                            <button
                              className="campaign-icon-btn delete"
                              onClick={() => deleteProduct(product._id)}
                            >
                              Delete
                            </button>
                          </div>
                        </div>

                        <h4>{product.modelName}</h4>

                        <p className="campaign-product-brand">
                          {[product.brand, product.variant]
                            .filter(Boolean)
                            .join(" • ") || "No variant added"}
                        </p>

                        <strong className="campaign-product-price">
                          {product.approximatePrice || "Price not added"}
                        </strong>

                        <div className="campaign-product-specs">
                          {product.fuelType && <span>{product.fuelType}</span>}
                          {product.transmission && (
                            <span>{product.transmission}</span>
                          )}
                          {product.mileage && <span>{product.mileage}</span>}
                        </div>

                        {product.description && (
                          <p className="campaign-product-description">
                            {product.description}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="campaign-section-empty">
                    No car models added to this campaign yet.
                  </div>
                )}
              </div>

              <div className="campaign-section">
                <div className="campaign-section-header">
                  <div>
                    <h3>Showroom Locations</h3>
                    <p>
                      Locations used by the AI agent for test-drive
                      recommendations.
                    </p>
                  </div>

                  <button
                    className="campaign-primary-btn"
                    onClick={openAddLocation}
                  >
                    + Add Showroom
                  </button>
                </div>

                {selectedCampaign.locations?.length ? (
                  <div className="campaign-location-grid">
                    {selectedCampaign.locations.map((location) => (
                      <div
                        className="campaign-location-card"
                        key={location._id}
                      >
                        <div className="campaign-location-top">
                          <div className="campaign-location-icon">⌖</div>

                          <div className="campaign-actions">
                            <button
                              className="campaign-icon-btn"
                              onClick={() => openEditLocation(location)}
                            >
                              Edit
                            </button>

                            <button
                              className="campaign-icon-btn delete"
                              onClick={() => deleteLocation(location._id)}
                            >
                              Delete
                            </button>
                          </div>
                        </div>

                        <h4>{location.showroomName}</h4>
                        <p>{location.address}</p>

                        <p>
                          {[location.city, location.state, location.pincode]
                            .filter(Boolean)
                            .join(", ")}
                        </p>

                        {location.contactNumber && (
                          <small>Contact: {location.contactNumber}</small>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="campaign-section-empty">
                    No showroom locations added yet.
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      </div>

      {/* Campaign modal *}
      {showCampaignForm && (
        <div className="campaign-modal-overlay">
          <form className="campaign-modal" onSubmit={saveCampaign}>
            <div className="campaign-modal-header">
              <h2>
                {campaignForm._id ? "Edit Campaign" : "Create Campaign"}
              </h2>

              <button
                type="button"
                onClick={() => {
                  setShowCampaignForm(false);
                  setCampaignForm({ ...emptyCampaign });
                }}
              >
                ×
              </button>
            </div>

            <label>Campaign Name *</label>
            <input
              name="name"
              value={campaignForm.name}
              onChange={updateCampaignField}
              placeholder="e.g. Winter Car Campaign"
              required
            />

            <label>Brand</label>
            <input
              name="brand"
              value={campaignForm.brand}
              onChange={updateCampaignField}
              placeholder="e.g. Hyundai"
            />

            <label>Description</label>
            <textarea
              name="description"
              value={campaignForm.description}
              onChange={updateCampaignField}
              placeholder="Campaign details..."
            />

            <label>Status</label>
            <select
              name="status"
              value={campaignForm.status}
              onChange={updateCampaignField}
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>

            <div className="campaign-modal-footer">
              <button
                type="button"
                className="campaign-secondary-btn"
                onClick={() => {
                  setShowCampaignForm(false);
                  setCampaignForm({ ...emptyCampaign });
                }}
              >
                Cancel
              </button>

              <button className="campaign-primary-btn" disabled={saving}>
                {saving ? "Saving..." : "Save Campaign"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Product modal *}
      {showProductForm && (
        <div className="campaign-modal-overlay">
          <form
            className="campaign-modal campaign-modal-wide"
            onSubmit={saveProduct}
          >
            <div className="campaign-modal-header">
              <h2>
                {editingProductId ? "Edit Car Model" : "Add Car Model"}
              </h2>

              <button
                type="button"
                onClick={() => {
                  setShowProductForm(false);
                  setEditingProductId(null);
                  setProductForm({ ...emptyProduct });
                }}
              >
                ×
              </button>
            </div>

            <div className="campaign-form-grid">
              <div>
                <label>Model Name *</label>
                <input
                  name="modelName"
                  value={productForm.modelName}
                  onChange={updateProductField}
                  required
                  placeholder="Creta"
                />
              </div>

              <div>
                <label>Brand</label>
                <input
                  name="brand"
                  value={productForm.brand}
                  onChange={updateProductField}
                  placeholder="Hyundai"
                />
              </div>

              <div>
                <label>Variant</label>
                <input
                  name="variant"
                  value={productForm.variant}
                  onChange={updateProductField}
                  placeholder="SX(O)"
                />
              </div>

              <div>
                <label>Approximate Price</label>
                <input
                  name="approximatePrice"
                  value={productForm.approximatePrice}
                  onChange={updateProductField}
                  placeholder="₹15 lakh"
                />
              </div>

              <div>
                <label>Fuel Type</label>
                <input
                  name="fuelType"
                  value={productForm.fuelType}
                  onChange={updateProductField}
                  placeholder="Petrol / Diesel / EV"
                />
              </div>

              <div>
                <label>Transmission</label>
                <input
                  name="transmission"
                  value={productForm.transmission}
                  onChange={updateProductField}
                  placeholder="Manual / Automatic"
                />
              </div>

              <div>
                <label>Mileage</label>
                <input
                  name="mileage"
                  value={productForm.mileage}
                  onChange={updateProductField}
                  placeholder="17 km/l"
                />
              </div>

              <div>
                <label>Engine</label>
                <input
                  name="engine"
                  value={productForm.engine}
                  onChange={updateProductField}
                  placeholder="1497 cc"
                />
              </div>
            </div>

            <label>Features (comma separated)</label>
            <textarea
              name="features"
              value={productForm.features}
              onChange={updateProductField}
              placeholder="Sunroof, Touchscreen, Rear Camera"
            />

            <label>Description</label>
            <textarea
              name="description"
              value={productForm.description}
              onChange={updateProductField}
              placeholder="Car details for AI agent..."
            />

            <div className="campaign-modal-footer">
              <button
                type="button"
                className="campaign-secondary-btn"
                onClick={() => {
                  setShowProductForm(false);
                  setEditingProductId(null);
                  setProductForm({ ...emptyProduct });
                }}
              >
                Cancel
              </button>

              <button className="campaign-primary-btn" disabled={saving}>
                {saving ? "Saving..." : "Save Car"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Showroom modal *}
      {showLocationForm && (
        <div className="campaign-modal-overlay">
          <form className="campaign-modal" onSubmit={saveLocation}>
            <div className="campaign-modal-header">
              <h2>
                {editingLocationId ? "Edit Showroom" : "Add Showroom"}
              </h2>

              <button
                type="button"
                onClick={() => {
                  setShowLocationForm(false);
                  setEditingLocationId(null);
                  setLocationForm({ ...emptyLocation });
                }}
              >
                ×
              </button>
            </div>

            <label>Showroom Name *</label>
            <input
              name="showroomName"
              value={locationForm.showroomName}
              onChange={updateLocationField}
              required
              placeholder="Hyundai Lucknow"
            />

            <label>Address *</label>
            <textarea
              name="address"
              value={locationForm.address}
              onChange={updateLocationField}
              required
              placeholder="Complete showroom address"
            />

            <label>City *</label>
            <input
              name="city"
              value={locationForm.city}
              onChange={updateLocationField}
              required
              placeholder="Lucknow"
            />

            <label>State</label>
            <input
              name="state"
              value={locationForm.state}
              onChange={updateLocationField}
              placeholder="Uttar Pradesh"
            />

            <label>Pincode</label>
            <input
              name="pincode"
              value={locationForm.pincode}
              onChange={updateLocationField}
              placeholder="226001"
            />

            <label>Contact Number</label>
            <input
              name="contactNumber"
              value={locationForm.contactNumber}
              onChange={updateLocationField}
              placeholder="Showroom contact number"
            />

            <div className="campaign-modal-footer">
              <button
                type="button"
                className="campaign-secondary-btn"
                onClick={() => {
                  setShowLocationForm(false);
                  setEditingLocationId(null);
                  setLocationForm({ ...emptyLocation });
                }}
              >
                Cancel
              </button>

              <button className="campaign-primary-btn" disabled={saving}>
                {saving ? "Saving..." : "Save Showroom"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default Campaigns;
*/




//UPDATED FOR AUTOMATIC DRIVE BOOKING
import { useEffect, useState, useCallback } from "react";
import API from "../config/api";
import "../styles/Campaigns.css";

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const emptyCampaign = {
  name: "",
  brand: "",
  description: "",
  status: "active",
};

const emptyProduct = {
  modelName: "",
  brand: "",
  variant: "",
  approximatePrice: "",
  fuelType: "",
  transmission: "",
  mileage: "",
  engine: "",
  features: "",
  description: "",
};

const emptyLocation = {
  showroomName: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
  contactNumber: "",
  officeHours: {
    days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    openTime: "09:00",
    closeTime: "18:00",
    timezone: "Asia/Kolkata",
  },
};

function Campaigns() {
  const [campaigns, setCampaigns] = useState([]);
  const [selectedCampaign, setSelectedCampaign] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [campaignForm, setCampaignForm] = useState(emptyCampaign);
  const [productForm, setProductForm] = useState(emptyProduct);
  const [locationForm, setLocationForm] = useState(emptyLocation);

  const [showCampaignForm, setShowCampaignForm] = useState(false);
  const [showProductForm, setShowProductForm] = useState(false);
  const [showLocationForm, setShowLocationForm] = useState(false);

  const [editingProductId, setEditingProductId] = useState(null);
  const [editingLocationId, setEditingLocationId] = useState(null);

  const request = useCallback(async (endpoint, options = {}) => {
    const token = localStorage.getItem("call_china_admin_token");

    const response = await fetch(`${API}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || "Something went wrong.");
    }

    return data;
  }, []);

  const loadCampaigns = useCallback(
    async (preferredId = null) => {
      try {
        setLoading(true);
        setError("");

        const data = await request("/campaigns");

        const campaignList = Array.isArray(data)
          ? data
          : Array.isArray(data.campaigns)
          ? data.campaigns
          : [];

        setCampaigns(campaignList);

        const targetId = preferredId || selectedCampaign?._id;

        const selected =
          campaignList.find(
            (item) => String(item._id) === String(targetId)
          ) || campaignList[0] || null;

        setSelectedCampaign(selected);
      } catch (err) {
        setError(err.message || "Unable to load campaigns.");
      } finally {
        setLoading(false);
      }
    },
    [request, selectedCampaign?._id]
  );

  useEffect(() => {
    loadCampaigns();
  }, [loadCampaigns]);

  // Campaign actions
  const openCreateCampaign = () => {
    setCampaignForm({ ...emptyCampaign });
    setShowCampaignForm(true);
  };

  const openEditCampaign = () => {
    if (!selectedCampaign) return;

    setCampaignForm({
      _id: selectedCampaign._id,
      name: selectedCampaign.name || "",
      brand: selectedCampaign.brand || "",
      description: selectedCampaign.description || "",
      status: selectedCampaign.status || "active",
    });

    setShowCampaignForm(true);
  };

  const saveCampaign = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);

      const isEditing = Boolean(campaignForm._id);
      const endpoint = isEditing
        ? `/campaigns/${campaignForm._id}`
        : "/campaigns";

      const data = await request(endpoint, {
        method: isEditing ? "PATCH" : "POST",
        body: JSON.stringify({
          name: campaignForm.name,
          brand: campaignForm.brand,
          description: campaignForm.description,
          status: campaignForm.status,
        }),
      });

      const savedId =
        data.campaign?._id || data._id || campaignForm._id || null;

      setShowCampaignForm(false);
      setCampaignForm({ ...emptyCampaign });
      await loadCampaigns(savedId);
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteCampaign = async () => {
    if (!selectedCampaign) return;

    if (
      !window.confirm(
        `Delete campaign "${selectedCampaign.name}"? This will also delete its products and locations.`
      )
    ) {
      return;
    }

    try {
      await request(`/campaigns/${selectedCampaign._id}`, {
        method: "DELETE",
      });

      setSelectedCampaign(null);
      await loadCampaigns();
    } catch (err) {
      alert(err.message);
    }
  };

  // Product actions
  const openAddProduct = () => {
    setEditingProductId(null);
    setProductForm({ ...emptyProduct });
    setShowProductForm(true);
  };

  const openEditProduct = (product) => {
    setEditingProductId(product._id);

    setProductForm({
      modelName: product.modelName || "",
      brand: product.brand || "",
      variant: product.variant || "",
      approximatePrice: product.approximatePrice || "",
      fuelType: product.fuelType || "",
      transmission: product.transmission || "",
      mileage: product.mileage || "",
      engine: product.engine || "",
      features: Array.isArray(product.features)
        ? product.features.join(", ")
        : "",
      description: product.description || "",
    });

    setShowProductForm(true);
  };

  const saveProduct = async (e) => {
    e.preventDefault();
    if (!selectedCampaign) return;

    try {
      setSaving(true);

      const payload = {
        ...productForm,
        features: productForm.features
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      };

      const editing = Boolean(editingProductId);
      const endpoint = editing
        ? `/campaigns/${selectedCampaign._id}/products/${editingProductId}`
        : `/campaigns/${selectedCampaign._id}/products`;

      await request(endpoint, {
        method: editing ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      });

      const campaignId = selectedCampaign._id;

      setShowProductForm(false);
      setProductForm({ ...emptyProduct });
      setEditingProductId(null);

      await loadCampaigns(campaignId);
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteProduct = async (productId) => {
    if (!selectedCampaign || !window.confirm("Delete this car model?")) return;

    try {
      const campaignId = selectedCampaign._id;

      await request(
        `/campaigns/${campaignId}/products/${productId}`,
        { method: "DELETE" }
      );

      await loadCampaigns(campaignId);
    } catch (err) {
      alert(err.message);
    }
  };

  // Showroom actions
  const openAddLocation = () => {
    setEditingLocationId(null);
    setLocationForm({
      ...emptyLocation,
      officeHours: { ...emptyLocation.officeHours, days: [...emptyLocation.officeHours.days] },
    });
    setShowLocationForm(true);
  };

  const openEditLocation = (location) => {
    const savedHours = location.officeHours || {};

    setEditingLocationId(location._id);

    setLocationForm({
      showroomName: location.showroomName || "",
      address: location.address || "",
      city: location.city || "",
      state: location.state || "",
      pincode: location.pincode || "",
      contactNumber: location.contactNumber || "",
      officeHours: {
        days: Array.isArray(savedHours.days)
          ? savedHours.days
          : [...emptyLocation.officeHours.days],
        openTime: savedHours.openTime || "09:00",
        closeTime: savedHours.closeTime || "18:00",
        timezone: savedHours.timezone || "Asia/Kolkata",
      },
    });

    setShowLocationForm(true);
  };

  const toggleWorkingDay = (day) => {
    setLocationForm((prev) => {
      const currentDays = prev.officeHours.days || [];
      const days = currentDays.includes(day)
        ? currentDays.filter((item) => item !== day)
        : [...currentDays, day];

      return {
        ...prev,
        officeHours: {
          ...prev.officeHours,
          days: DAYS.filter((item) => days.includes(item)),
        },
      };
    });
  };

  const saveLocation = async (e) => {
    e.preventDefault();
    if (!selectedCampaign) return;

    const { openTime, closeTime, days } = locationForm.officeHours;

    if (!days.length) {
      alert("Please select at least one working day.");
      return;
    }

    if (!openTime || !closeTime || closeTime <= openTime) {
      alert("Closing time must be later than opening time.");
      return;
    }

    try {
      setSaving(true);

      const editing = Boolean(editingLocationId);
      const endpoint = editing
        ? `/campaigns/${selectedCampaign._id}/locations/${editingLocationId}`
        : `/campaigns/${selectedCampaign._id}/locations`;

      await request(endpoint, {
        method: editing ? "PATCH" : "POST",
        body: JSON.stringify(locationForm),
      });

      const campaignId = selectedCampaign._id;

      setShowLocationForm(false);
      setLocationForm(emptyLocation);
      setEditingLocationId(null);

      await loadCampaigns(campaignId);
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteLocation = async (locationId) => {
    if (!selectedCampaign || !window.confirm("Delete this showroom location?")) {
      return;
    }

    try {
      const campaignId = selectedCampaign._id;

      await request(
        `/campaigns/${campaignId}/locations/${locationId}`,
        { method: "DELETE" }
      );

      await loadCampaigns(campaignId);
    } catch (err) {
      alert(err.message);
    }
  };

  // Form handlers
  const updateCampaignField = (e) => {
    const { name, value } = e.target;
    setCampaignForm((prev) => ({ ...prev, [name]: value }));
  };

  const updateProductField = (e) => {
    const { name, value } = e.target;
    setProductForm((prev) => ({ ...prev, [name]: value }));
  };

  const updateLocationField = (e) => {
    const { name, value } = e.target;
    setLocationForm((prev) => ({ ...prev, [name]: value }));
  };

  const updateOfficeHourField = (e) => {
    const { name, value } = e.target;

    setLocationForm((prev) => ({
      ...prev,
      officeHours: {
        ...prev.officeHours,
        [name]: value,
      },
    }));
  };

  if (loading) {
    return <div className="campaign-loading">Loading campaigns...</div>;
  }

  return (
    <div className="campaign-page">
      <div className="campaign-header">
        <div>
          <h1>Campaign Management</h1>
          <p>Manage your automotive campaigns, car models and showrooms.</p>
        </div>

        <button className="campaign-primary-btn" onClick={openCreateCampaign}>
          + Create Campaign
        </button>
      </div>

      {error && <div className="campaign-error">{error}</div>}

      <div className="campaign-layout">
        <aside className="campaign-list-panel">
          <div className="campaign-list-heading">
            <h3>All Campaigns</h3>
            <span>{campaigns.length}</span>
          </div>

          {campaigns.length === 0 ? (
            <div className="campaign-empty-small">No campaigns created yet.</div>
          ) : (
            campaigns.map((campaign) => (
              <button
                key={campaign._id}
                className={`campaign-list-item ${
                  selectedCampaign?._id === campaign._id ? "selected" : ""
                }`}
                onClick={() => setSelectedCampaign(campaign)}
              >
                <div className="campaign-list-item-top">
                  <strong>{campaign.name}</strong>
                  <span className={`campaign-status ${campaign.status}`}>
                    {campaign.status}
                  </span>
                </div>

                <small>{campaign.brand || "Automotive Campaign"}</small>

                <div className="campaign-list-meta">
                  <span>{campaign.products?.length || 0} cars</span>
                  <span>{campaign.locations?.length || 0} showrooms</span>
                </div>
              </button>
            ))
          )}
        </aside>

        <section className="campaign-detail-panel">
          {!selectedCampaign ? (
            <div className="campaign-empty">
              <div className="campaign-empty-icon">🚘</div>
              <h2>No campaign selected</h2>
              <p>Create a campaign to start adding car models and showrooms.</p>
              <button className="campaign-primary-btn" onClick={openCreateCampaign}>
                Create Your First Campaign
              </button>
            </div>
          ) : (
            <>
              <div className="campaign-detail-header">
                <div>
                  <span className="campaign-eyebrow">CAMPAIGN DETAILS</span>
                  <h2>{selectedCampaign.name}</h2>
                  <p>{selectedCampaign.description || "No description added."}</p>
                </div>

                <div className="campaign-actions">
                  <button className="campaign-secondary-btn" onClick={openEditCampaign}>
                    Edit
                  </button>
                  <button className="campaign-danger-btn" onClick={deleteCampaign}>
                    Delete
                  </button>
                </div>
              </div>

              <div className="campaign-stats">
                <div className="campaign-stat-card">
                  <span>Total Cars</span>
                  <strong>{selectedCampaign.products?.length || 0}</strong>
                </div>
                <div className="campaign-stat-card">
                  <span>Showroom Locations</span>
                  <strong>{selectedCampaign.locations?.length || 0}</strong>
                </div>
                <div className="campaign-stat-card">
                  <span>Status</span>
                  <strong className="campaign-stat-status">{selectedCampaign.status}</strong>
                </div>
              </div>

              {/* Car models */}
              <div className="campaign-section">
                <div className="campaign-section-header">
                  <div>
                    <h3>Car Models</h3>
                    <p>Cars that your AI agent can discuss with customers.</p>
                  </div>
                  <button className="campaign-primary-btn" onClick={openAddProduct}>
                    + Add Car
                  </button>
                </div>

                {selectedCampaign.products?.length ? (
                  <div className="campaign-product-grid">
                    {selectedCampaign.products.map((product) => (
                      <div className="campaign-product-card" key={product._id}>
                        <div className="campaign-product-top">
                          <div className="campaign-car-icon">🚘</div>
                          <div className="campaign-actions">
                            <button className="campaign-icon-btn" onClick={() => openEditProduct(product)}>
                              Edit
                            </button>
                            <button className="campaign-icon-btn delete" onClick={() => deleteProduct(product._id)}>
                              Delete
                            </button>
                          </div>
                        </div>

                        <h4>{product.modelName}</h4>
                        <p className="campaign-product-brand">
                          {[product.brand, product.variant].filter(Boolean).join(" • ") || "No variant added"}
                        </p>
                        <strong className="campaign-product-price">
                          {product.approximatePrice || "Price not added"}
                        </strong>

                        <div className="campaign-product-specs">
                          {product.fuelType && <span>{product.fuelType}</span>}
                          {product.transmission && <span>{product.transmission}</span>}
                          {product.mileage && <span>{product.mileage}</span>}
                        </div>

                        {product.description && (
                          <p className="campaign-product-description">{product.description}</p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="campaign-section-empty">No car models added to this campaign yet.</div>
                )}
              </div>

              {/* Showrooms */}
              <div className="campaign-section">
                <div className="campaign-section-header">
                  <div>
                    <h3>Showroom Locations</h3>
                    <p>Locations and working hours used for test-drive bookings.</p>
                  </div>
                  <button className="campaign-primary-btn" onClick={openAddLocation}>
                    + Add Showroom
                  </button>
                </div>

                {selectedCampaign.locations?.length ? (
                  <div className="campaign-location-grid">
                    {selectedCampaign.locations.map((location) => (
                      <div className="campaign-location-card" key={location._id}>
                        <div className="campaign-location-top">
                          <div className="campaign-location-icon">⌖</div>
                          <div className="campaign-actions">
                            <button className="campaign-icon-btn" onClick={() => openEditLocation(location)}>
                              Edit
                            </button>
                            <button className="campaign-icon-btn delete" onClick={() => deleteLocation(location._id)}>
                              Delete
                            </button>
                          </div>
                        </div>

                        <h4>{location.showroomName}</h4>
                        <p>{location.address}</p>
                        <p>
                          {[location.city, location.state, location.pincode].filter(Boolean).join(", ")}
                        </p>

                        {location.contactNumber && <small>Contact: {location.contactNumber}</small>}

                        <div className="campaign-office-hours">
                          <strong>Working Hours</strong>
                          <p>
                            {(location.officeHours?.days || []).join(", ") || "Days not configured"}
                          </p>
                          <p>
                            {location.officeHours?.openTime || "—"} – {location.officeHours?.closeTime || "—"}
                          </p>
                          <small>{location.officeHours?.timezone || "Asia/Kolkata"}</small>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="campaign-section-empty">No showroom locations added yet.</div>
                )}
              </div>
            </>
          )}
        </section>
      </div>

      {/* Campaign modal */}
      {showCampaignForm && (
        <div className="campaign-modal-overlay">
          <form className="campaign-modal" onSubmit={saveCampaign}>
            <div className="campaign-modal-header">
              <h2>{campaignForm._id ? "Edit Campaign" : "Create Campaign"}</h2>
              <button type="button" onClick={() => setShowCampaignForm(false)}>×</button>
            </div>

            <label>Campaign Name *</label>
            <input name="name" value={campaignForm.name} onChange={updateCampaignField} required placeholder="e.g. Winter Car Campaign" />

            <label>Brand</label>
            <input name="brand" value={campaignForm.brand} onChange={updateCampaignField} placeholder="e.g. Hyundai" />

            <label>Description</label>
            <textarea name="description" value={campaignForm.description} onChange={updateCampaignField} placeholder="Campaign details..." />

            <label>Status</label>
            <select name="status" value={campaignForm.status} onChange={updateCampaignField}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>

            <div className="campaign-modal-footer">
              <button type="button" className="campaign-secondary-btn" onClick={() => setShowCampaignForm(false)}>
                Cancel
              </button>
              <button className="campaign-primary-btn" disabled={saving}>
                {saving ? "Saving..." : "Save Campaign"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Product modal */}
      {showProductForm && (
        <div className="campaign-modal-overlay">
          <form className="campaign-modal campaign-modal-wide" onSubmit={saveProduct}>
            <div className="campaign-modal-header">
              <h2>{editingProductId ? "Edit Car Model" : "Add Car Model"}</h2>
              <button type="button" onClick={() => {
                setShowProductForm(false);
                setEditingProductId(null);
                setProductForm({ ...emptyProduct });
              }}>×</button>
            </div>

            <div className="campaign-form-grid">
              <div>
                <label>Model Name *</label>
                <input name="modelName" value={productForm.modelName} onChange={updateProductField} required placeholder="Creta" />
              </div>
              <div>
                <label>Brand</label>
                <input name="brand" value={productForm.brand} onChange={updateProductField} placeholder="Hyundai" />
              </div>
              <div>
                <label>Variant</label>
                <input name="variant" value={productForm.variant} onChange={updateProductField} placeholder="SX(O)" />
              </div>
              <div>
                <label>Approximate Price</label>
                <input name="approximatePrice" value={productForm.approximatePrice} onChange={updateProductField} placeholder="₹15 lakh" />
              </div>
              <div>
                <label>Fuel Type</label>
                <input name="fuelType" value={productForm.fuelType} onChange={updateProductField} placeholder="Petrol / Diesel / EV" />
              </div>
              <div>
                <label>Transmission</label>
                <input name="transmission" value={productForm.transmission} onChange={updateProductField} placeholder="Manual / Automatic" />
              </div>
              <div>
                <label>Mileage</label>
                <input name="mileage" value={productForm.mileage} onChange={updateProductField} placeholder="17 km/l" />
              </div>
              <div>
                <label>Engine</label>
                <input name="engine" value={productForm.engine} onChange={updateProductField} placeholder="1497 cc" />
              </div>
            </div>

            <label>Features (comma separated)</label>
            <textarea name="features" value={productForm.features} onChange={updateProductField} placeholder="Sunroof, Touchscreen, Rear Camera" />

            <label>Description</label>
            <textarea name="description" value={productForm.description} onChange={updateProductField} placeholder="Car details for AI agent..." />

            <div className="campaign-modal-footer">
              <button type="button" className="campaign-secondary-btn" onClick={() => {
                setShowProductForm(false);
                setEditingProductId(null);
                setProductForm({ ...emptyProduct });
              }}>Cancel</button>
              <button className="campaign-primary-btn" disabled={saving}>
                {saving ? "Saving..." : "Save Car"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Showroom modal */}
      {showLocationForm && (
        <div className="campaign-modal-overlay">
          <form className="campaign-modal campaign-modal-wide" onSubmit={saveLocation}>
            <div className="campaign-modal-header">
              <h2>{editingLocationId ? "Edit Showroom" : "Add Showroom"}</h2>
              <button type="button" onClick={() => {
                setShowLocationForm(false);
                setEditingLocationId(null);
              }}>×</button>
            </div>

            <label>Showroom Name *</label>
            <input name="showroomName" value={locationForm.showroomName} onChange={updateLocationField} required placeholder="Hyundai Lucknow" />

            <label>Address *</label>
            <textarea name="address" value={locationForm.address} onChange={updateLocationField} required placeholder="Complete showroom address" />

            <div className="campaign-form-grid">
              <div>
                <label>City *</label>
                <input name="city" value={locationForm.city} onChange={updateLocationField} required placeholder="Lucknow" />
              </div>
              <div>
                <label>State</label>
                <input name="state" value={locationForm.state} onChange={updateLocationField} placeholder="Uttar Pradesh" />
              </div>
              <div>
                <label>Pincode</label>
                <input name="pincode" value={locationForm.pincode} onChange={updateLocationField} placeholder="226001" />
              </div>
              <div>
                <label>Contact Number</label>
                <input name="contactNumber" value={locationForm.contactNumber} onChange={updateLocationField} placeholder="Showroom contact number" />
              </div>
            </div>

            <div className="campaign-office-hours-form">
              <h3>Test Drive Working Hours</h3>
              <p>AI agent will offer bookings only during these hours.</p>

              <label>Working Days *</label>
              <div className="campaign-working-days">
                {DAYS.map((day) => (
                  <label key={day} className="campaign-day-option">
                    <input
                      type="checkbox"
                      checked={locationForm.officeHours.days.includes(day)}
                      onChange={() => toggleWorkingDay(day)}
                    />
                    <span>{day.slice(0, 3)}</span>
                  </label>
                ))}
              </div>

              <div className="campaign-form-grid">
                <div>
                  <label>Opening Time *</label>
                  <input
                    type="time"
                    name="openTime"
                    value={locationForm.officeHours.openTime}
                    onChange={updateOfficeHourField}
                    required
                  />
                </div>
                <div>
                  <label>Closing Time *</label>
                  <input
                    type="time"
                    name="closeTime"
                    value={locationForm.officeHours.closeTime}
                    onChange={updateOfficeHourField}
                    required
                  />
                </div>
              </div>

              <label>Timezone</label>
              <select
                name="timezone"
                value={locationForm.officeHours.timezone}
                onChange={updateOfficeHourField}
              >
                <option value="Asia/Kolkata">India Standard Time (Asia/Kolkata)</option>
                <option value="Asia/Dubai">Gulf Standard Time (Asia/Dubai)</option>
                <option value="Europe/London">UK Time (Europe/London)</option>
                <option value="America/New_York">Eastern Time (America/New_York)</option>
                <option value="America/Los_Angeles">Pacific Time (America/Los_Angeles)</option>
              </select>
            </div>

            <div className="campaign-modal-footer">
              <button type="button" className="campaign-secondary-btn" onClick={() => {
                setShowLocationForm(false);
                setEditingLocationId(null);
              }}>Cancel</button>
              <button className="campaign-primary-btn" disabled={saving}>
                {saving ? "Saving..." : "Save Showroom"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default Campaigns;