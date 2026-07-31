import React, { useEffect, useState } from "react";
import { createRecord, updateRecord, fetchOptions } from "../../api/salesPurchases";

// Buckets fields into labeled sections so a 12+ field document form reads
// as a form instead of a wall of inputs. Order is fixed; any field not
// matched by a bucket's test falls into "Other" so nothing is ever dropped.
const SECTION_BUCKETS = [
  { title: "Document Details", test: (n) => ["number", "status", "date", "due_date", "opportunity_id"].includes(n) },
  { title: "Party", test: (n) => /(account_id|supplier_id|warehouse_id|quote_id|purchase_order_id)$/.test(n) },
  { title: "Contact & Address", test: (n) => ["billing_contact_id", "shipping_contact_id", "billing_address", "shipping_address"].includes(n) },
  { title: "Tax Details", test: (n) => ["gstin", "place_of_supply", "gst_treatment"].includes(n) },
  { title: "Charges", test: (n) => ["discount", "tax_rate", "shipping_charge", "shipping_provider"].includes(n) },
  { title: "Notes", test: (n) => n === "notes" },
];

const groupFields = (fields) => {
  const buckets = SECTION_BUCKETS.map((b) => ({ title: b.title, fields: [] }));
  const other = { title: "Other", fields: [] };
  (fields || []).forEach((field) => {
    const bucket = SECTION_BUCKETS.find((b) => b.test(field.name));
    if (bucket) {
      buckets[SECTION_BUCKETS.indexOf(bucket)].fields.push(field);
    } else {
      other.fields.push(field);
    }
  });
  return [...buckets, other].filter((b) => b.fields.length > 0);
};

const GenericDrawer = ({ config, mode, record, onClose, refresh }) => {
  const isView = mode === "view";
  const isEdit = mode === "edit";

  const emptyForm = () => {
    const f = {};
    (config.fields || []).forEach((field) => { f[field.name] = ""; });
    return f;
  };

  const [form, setForm] = useState(emptyForm());
  const [partyOptions, setPartyOptions] = useState({});
  const [productOptions, setProductOptions] = useState([]);
  const [loadingOptions, setLoadingOptions] = useState({});
  const [lineItems, setLineItems] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const endpoints = new Set();
    (config.fields || []).forEach((f) => f.partyEndpoint && endpoints.add(f.partyEndpoint));
    endpoints.forEach((ep) => {
      setLoadingOptions((prev) => ({ ...prev, [ep]: true }));
      fetchOptions(ep)
        .then((res) => setPartyOptions((prev) => ({ ...prev, [ep]: res.data })))
        .catch((err) => console.error("Failed to load options", ep, err))
        .finally(() => setLoadingOptions((prev) => ({ ...prev, [ep]: false })));
    });

    if (config.hasLineItems) {
      setLoadingOptions((prev) => ({ ...prev, __products: true }));
      fetchOptions("/api/sales/products")
        .then((res) => setProductOptions(res.data))
        .catch((err) => console.error("Failed to load products", err))
        .finally(() => setLoadingOptions((prev) => ({ ...prev, __products: false })));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.endpoint]);

  useEffect(() => {
    if (record) {
      const f = {};
      (config.fields || []).forEach((field) => { f[field.name] = record[field.name] ?? ""; });
      setForm(f);
      setLineItems(
        (record.line_items || []).map((li) => ({
          product_id: li.product_id || "",
          description: li.description || "",
          hsn_sac_code: li.hsn_sac_code || "",
          quantity: li.quantity || 1,
          unit_price: li.unit_price || 0,
        }))
      );
    } else {
      setForm(emptyForm());
      setLineItems(config.hasLineItems ? [{ product_id: "", description: "", hsn_sac_code: "", quantity: 1, unit_price: 0 }] : []);
    }
    setError("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [record]);

  const handleChange = (e) => {
    if (isView) return;
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const updateLineItem = (idx, field, value) => {
    setLineItems((prev) => prev.map((li, i) => (i === idx ? { ...li, [field]: value } : li)));
  };

  const addLineItem = () => {
    setLineItems((prev) => [...prev, { product_id: "", description: "", hsn_sac_code: "", quantity: 1, unit_price: 0 }]);
  };

  const removeLineItem = (idx) => {
    setLineItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const total = lineItems.reduce(
    (sum, li) => sum + (Number(li.quantity) || 0) * (Number(li.unit_price) || 0),
    0
  );

  const handleSubmit = async () => {
    const requiredField = (config.fields || []).find((f) => f.required && !String(form[f.name] || "").trim());
    if (requiredField) {
      setError(`${requiredField.label} is required`);
      return;
    }

    const payload = { ...form };
    if (config.hasLineItems) {
      payload.line_items = lineItems.filter((li) => li.product_id || li.description);
    }

    try {
      setSaving(true);
      if (isEdit) {
        await updateRecord(config.endpoint, record.id, payload);
      } else {
        await createRecord(config.endpoint, payload);
      }
      refresh();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to save record");
    } finally {
      setSaving(false);
    }
  };

  const title =
    mode === "create"
      ? `New ${config.singularLabel || config.label.replace(/s$/, "")}`
      : mode === "edit"
      ? "Edit"
      : "View";

  const renderField = (field) => {
    if (field.type === "textarea") {
      return (
        <textarea
          name={field.name}
          value={form[field.name] || ""}
          onChange={handleChange}
          disabled={isView}
          rows={3}
          className="pj-textarea"
        />
      );
    }
    if (field.type === "select") {
      return (
        <select name={field.name} value={form[field.name] || ""} onChange={handleChange} disabled={isView}>
          <option value="">Select</option>
          {(field.options || []).map((o) => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>
      );
    }
    if (field.type === "party-select") {
      const options = partyOptions[field.partyEndpoint] || [];
      const isLoading = !!loadingOptions[field.partyEndpoint];
      return (
        <select name={field.name} value={form[field.name] || ""} onChange={handleChange} disabled={isView || isLoading}>
          <option value="">{isLoading ? "Loading..." : "Select"}</option>
          {options.map((o) => (
            // Not every entity has a "name" field (Quotes/Purchase Orders use
            // "number" instead), so fall back through number, then #id.
            <option key={o.id} value={o.id}>{o.name || o.number || `#${o.id}`}</option>
          ))}
        </select>
      );
    }
    if (field.type === "date") {
      return <input type="date" name={field.name} value={form[field.name] || ""} onChange={handleChange} disabled={isView} />;
    }
    if (field.type === "number") {
      return <input type="number" step="0.01" name={field.name} value={form[field.name] || ""} onChange={handleChange} disabled={isView} />;
    }
    return <input type="text" name={field.name} value={form[field.name] || ""} onChange={handleChange} disabled={isView} />;
  };

  return (
    <div className="drawer pj-drawer sp-drawer">
      <div className="drawer-header">
        <div>
          <span className="drawer-kicker">{config.singularLabel || config.label.replace(/s$/, "")}</span>
          <h3>{title}</h3>
        </div>
        <button className="icon-btn" onClick={onClose} aria-label="Close">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      <div className={`drawer-body ${isView ? "is-view" : ""}`}>
        {groupFields(config.fields).map((section) => (
          <div className="sp-field-section" key={section.title}>
            <div className="sp-field-section-title">{section.title}</div>
            <div className="grid sp-fields-grid">
              {section.fields.map((field) => (
                <div className="field" key={field.name} style={field.type === "textarea" ? { gridColumn: "1 / -1" } : undefined}>
                  <label>{field.label}{field.required ? " *" : ""}</label>
                  {renderField(field)}
                </div>
              ))}
            </div>
          </div>
        ))}

        {config.hasLineItems && (
          <div className="sp-line-items">
            <div className="sp-line-items-head">
              <span>Line Items</span>
              {!isView && <button className="btn-outline sp-add-line" onClick={addLineItem}>+ Add Line</button>}
            </div>

            <div className="sp-line-items-table">
              <div className={`sp-line-row sp-line-head ${config.showHsnSac ? "sp-line-row-hsn" : ""}`}>
                <div>Product</div>
                <div>Description</div>
                {config.showHsnSac && <div>HSN/SAC</div>}
                <div>Qty</div>
                <div>Unit Price</div>
                <div>Total</div>
                {!isView && <div></div>}
              </div>
              {lineItems.map((li, idx) => (
                <div className={`sp-line-row ${config.showHsnSac ? "sp-line-row-hsn" : ""}`} key={idx}>
                  <select value={li.product_id} onChange={(e) => updateLineItem(idx, "product_id", e.target.value)} disabled={isView || loadingOptions.__products}>
                    <option value="">{loadingOptions.__products ? "Loading..." : "Select product"}</option>
                    {productOptions.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                  <input
                    value={li.description}
                    onChange={(e) => updateLineItem(idx, "description", e.target.value)}
                    disabled={isView}
                    placeholder="Description"
                  />
                  {config.showHsnSac && (
                    <input
                      value={li.hsn_sac_code || ""}
                      onChange={(e) => updateLineItem(idx, "hsn_sac_code", e.target.value)}
                      disabled={isView}
                      placeholder="SAC code"
                    />
                  )}
                  <input
                    type="number"
                    step="0.01"
                    value={li.quantity}
                    onChange={(e) => updateLineItem(idx, "quantity", e.target.value)}
                    disabled={isView}
                  />
                  <input
                    type="number"
                    step="0.01"
                    value={li.unit_price}
                    onChange={(e) => updateLineItem(idx, "unit_price", e.target.value)}
                    disabled={isView}
                  />
                  <div className="sp-line-total">
                    ₹{((Number(li.quantity) || 0) * (Number(li.unit_price) || 0)).toFixed(2)}
                  </div>
                  {!isView && (
                    <button className="icon-btn sp-line-remove" onClick={() => removeLineItem(idx)}>✕</button>
                  )}
                </div>
              ))}
            </div>

            <div className="sp-line-items-total">Total: ₹{total.toFixed(2)}</div>
          </div>
        )}

        {error && <div className="doc-error">{error}</div>}
      </div>

      <div className="drawer-footer">
        <button className="btn-outline" onClick={onClose}>Cancel</button>
        {mode !== "view" && (
          <button className="btn-primary" onClick={handleSubmit} disabled={saving}>
            {saving ? "Saving..." : "Save"}
          </button>
        )}
      </div>
    </div>
  );
};

export default GenericDrawer;