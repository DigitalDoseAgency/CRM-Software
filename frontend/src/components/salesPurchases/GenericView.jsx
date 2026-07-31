import React, { useEffect, useRef, useState } from "react";
import { COMPANY_INFO } from "../../config/salesPurchasesConfig";
import { badgeStyle } from "./badgeStyle";

const API = "http://127.0.0.1:5000/api";

const formatDate = (value) => {
  if (!value) return "--";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
};

const money = (value) => `₹${Number(value || 0).toFixed(2)}`;

// Human labels for the related-record tables the backend can attach under
// record.related (only present on Quotes and Purchase Orders today - see
// RELATED_CHILDREN in models/sales_purchases.py).
const RELATED_LABELS = {
  sales_orders: "Sales Orders",
  invoices: "Invoices",
  receipt_orders: "Receipt Orders",
  bills: "Bills",
};

const GenericView = ({ config, record, partyMaps, onBack, onEdit, onDelete }) => {
  const invoiceRef = useRef(null);
  const [logoUrl, setLogoUrl] = useState(null);

  useEffect(() => {
    if (!config.documentStyle) return; // only Quotes/Invoices show a letterhead
    fetch(`${API}/admin/app-settings`, {
      headers: { Authorization: "Bearer " + localStorage.getItem("token") },
    })
      .then((r) => r.json())
      .then((data) => { if (data.logo_url) setLogoUrl(data.logo_url); })
      .catch(() => {});
  }, [config.documentStyle]);

  if (!record) return null;

  const displayValue = (field) => {
    const value = record[field.name];
    if (field.type === "party-select") {
      return partyMaps?.[field.partyEndpoint]?.[value] || (value ? `#${value}` : "--");
    }
    if (field.type === "date") return formatDate(value);
    if (value === undefined || value === null || value === "") return "--";
    return String(value);
  };

  // Only show a related-records section (Invoices, Sales Orders...) when it
  // actually has rows - a brand-new Quote hasn't spawned any yet, and an
  // empty "No Data" box for something the person hasn't touched just reads
  // as broken. (rows.length >= 0 was always true, so this was a no-op before.)
  const relatedEntries = Object.entries(record.related || {}).filter(([, rows]) => rows && rows.length > 0);
  const isInterState = config.showGst && Number(record.igst_amount || 0) > 0;
  // Only goods-moving entities (Sales/Purchase Orders, Transfer Orders...)
  // carry a shipping_charge field - service documents like Quotes/Invoices
  // don't, so skip the row entirely instead of showing a permanent ₹0.00.
  const hasShipping = (config.fields || []).some((f) => f.name === "shipping_charge");
  const partyField = (config.fields || []).find((f) => f.type === "party-select" && (f.name === "account_id" || f.name === "supplier_id"));
  const clientName = partyField
    ? partyMaps?.[partyField.partyEndpoint]?.[record[partyField.name]] || (record[partyField.name] ? `#${record[partyField.name]}` : "--")
    : "--";

  // Every document field that's already rendered explicitly by name in the
  // new letterhead/parties layout below. Anything left over (e.g. Quotes'
  // Opportunity / Contact Person, which are still in their config - only
  // Invoices had those trimmed out) falls into a small extra-fields grid
  // instead of silently vanishing.
  const explicitFieldNames = new Set([
    "number", partyField?.name, "date", "due_date", "status",
    "billing_address", "gstin", "place_of_supply", "gst_treatment",
    "discount", "notes",
  ]);
  const extraFields = (config.fields || []).filter((f) => !explicitFieldNames.has(f.name));

  // Invoice model has no partial-payment tracking, so this is a simple
  // stand-in: a Paid invoice owes nothing, anything else owes the full total.
  const balanceDue = (record.status || "").toLowerCase() === "paid" ? 0 : Number(record.total || 0);

  // Printing straight from window.print() on content nested inside the
  // dashboard's own layout is fragile - if any ancestor (main content
  // column, scroll container, etc.) has a fixed height with overflow, Chrome
  // can misjudge how many pages of content there "are" and print mostly-
  // blank pages. Cloning the invoice into a plain node attached directly to
  // <body> sidesteps that entirely: nothing about the app's layout can
  // interfere with a node that isn't nested inside it.
  const handlePrint = () => {
    const source = invoiceRef.current;
    if (!source) {
      window.print();
      return;
    }
    let mount = document.getElementById("print-mount");
    if (!mount) {
      mount = document.createElement("div");
      mount.id = "print-mount";
      document.body.appendChild(mount);
    }
    mount.innerHTML = source.outerHTML;
    document.body.classList.add("is-printing-doc");

    const cleanup = () => {
      document.body.classList.remove("is-printing-doc");
      mount.remove();
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    window.print();
  };


  const fieldsGrid = (fields) => (
    <div className="cv-grid">
      {fields.map((field) => (
        <div className={`cv-field ${field.type === "textarea" ? "cv-field-full" : ""}`} key={field.name}>
          <span className="cv-label">{field.label}</span>
          <span className="cv-value">{displayValue(field)}</span>
        </div>
      ))}
    </div>
  );

  const lineItemsBlock = (
    <>
      <div className="sp-line-items-table">
        <div className={`sp-line-row sp-line-head sp-line-head-view ${config.showHsnSac ? "cv-line-row-hsn" : ""}`}>
          <div>Description</div>
          {config.showHsnSac && <div>HSN/SAC</div>}
          <div>Qty</div>
          <div>Unit Price</div>
          <div>Total</div>
        </div>
        {(record.line_items || []).length === 0 ? (
          <div className="cv-section-empty">No Data</div>
        ) : (
          record.line_items.map((li) => (
            <div className={`sp-line-row sp-line-row-view ${config.showHsnSac ? "cv-line-row-hsn" : ""}`} key={li.id}>
              <div>{li.description || "--"}</div>
              {config.showHsnSac && <div>{li.hsn_sac_code || "--"}</div>}
              <div>{li.quantity}</div>
              <div>{money(li.unit_price)}</div>
              <div>{money(li.line_total)}</div>
            </div>
          ))
        )}
      </div>

      <div className="cv-totals-block">
        <div className="cv-totals-row">
          <span>Subtotal</span>
          <span>{money(record.subtotal)}</span>
        </div>
        <div className="cv-totals-row">
          <span>Discount</span>
          <span>-{money(record.discount)}</span>
        </div>
        {hasShipping && (
          <div className="cv-totals-row">
            <span>Shipping{record.shipping_provider ? ` (${record.shipping_provider})` : ""}</span>
            <span>{money(record.shipping_charge)}</span>
          </div>
        )}
        {config.showGst ? (
          isInterState ? (
            <div className="cv-totals-row">
              <span>IGST ({Number(record.igst_rate || 0)}%)</span>
              <span>{money(record.igst_amount)}</span>
            </div>
          ) : (
            <>
              <div className="cv-totals-row">
                <span>CGST ({Number(record.cgst_rate || 0)}%)</span>
                <span>{money(record.cgst_amount)}</span>
              </div>
              <div className="cv-totals-row">
                <span>SGST ({Number(record.sgst_rate || 0)}%)</span>
                <span>{money(record.sgst_amount)}</span>
              </div>
            </>
          )
        ) : config.showTax === false ? null : (
          <div className="cv-totals-row">
            <span>Tax{record.tax_rate ? ` (${Number(record.tax_rate)}%)` : ""}</span>
            <span>{money(record.tax_amount)}</span>
          </div>
        )}
        <div className="cv-totals-row cv-totals-grand">
          <span>Grand Total</span>
          <span>{money(record.total)}</span>
        </div>
      </div>
    </>
  );

  // New Zoho-style numbered line-item table + totals for the document
  // letterhead layout below. The old lineItemsBlock (plain grid rows) stays
  // untouched - it's still used by the non-document cv-layout branch for
  // every other document entity (Sales Orders, Bills, etc).
  const templateItemsBlock = (
    <div className="inv-items-table">
      <div className="inv-items-head">
        <div>#</div>
        <div>Item & Description</div>
        <div>Qty</div>
        <div>Rate</div>
        <div>Amount</div>
      </div>
      {(record.line_items || []).length === 0 ? (
        <div className="cv-section-empty">No Data</div>
      ) : (
        record.line_items.map((li, idx) => (
          <div className="inv-items-row" key={li.id}>
            <div className="inv-items-num">{idx + 1}</div>
            <div className="inv-items-desc">
              <div className="inv-items-desc-title">{li.description || "--"}</div>
              {config.showHsnSac && li.hsn_sac_code && (
                <div className="inv-items-desc-sub">SAC: {li.hsn_sac_code}</div>
              )}
            </div>
            <div className="inv-items-num-col">{li.quantity}</div>
            <div className="inv-items-num-col">{money(li.unit_price)}</div>
            <div className="inv-items-num-col inv-items-amount">{money(li.line_total)}</div>
          </div>
        ))
      )}
    </div>
  );

  const templateTotalsBlock = (
    <div className="inv-totals">
      <div className="inv-totals-row">
        <span>Sub Total</span>
        <span>{money(record.subtotal)}</span>
      </div>
      {Number(record.discount) > 0 && (
        <div className="inv-totals-row">
          <span>Discount</span>
          <span>-{money(record.discount)}</span>
        </div>
      )}
      {hasShipping && (
        <div className="inv-totals-row">
          <span>Shipping{record.shipping_provider ? ` (${record.shipping_provider})` : ""}</span>
          <span>{money(record.shipping_charge)}</span>
        </div>
      )}
      {config.showGst ? (
        isInterState ? (
          <div className="inv-totals-row">
            <span>IGST ({Number(record.igst_rate || 0)}%)</span>
            <span>{money(record.igst_amount)}</span>
          </div>
        ) : (
          <>
            <div className="inv-totals-row">
              <span>CGST ({Number(record.cgst_rate || 0)}%)</span>
              <span>{money(record.cgst_amount)}</span>
            </div>
            <div className="inv-totals-row">
              <span>SGST ({Number(record.sgst_rate || 0)}%)</span>
              <span>{money(record.sgst_amount)}</span>
            </div>
          </>
        )
      ) : config.showTax === false ? null : (
        <div className="inv-totals-row">
          <span>Tax{record.tax_rate ? ` (${Number(record.tax_rate)}%)` : ""}</span>
          <span>{money(record.tax_amount)}</span>
        </div>
      )}
      <div className="inv-totals-row inv-totals-grand">
        <span>Total</span>
        <span>{money(record.total)}</span>
      </div>
    </div>
  );

  const relatedBlock = relatedEntries.map(([tableKey, rows]) => (
    <div className="cv-invoice-section" key={tableKey}>
      <div className="cv-section-head">
        <span className="cv-dot cv-dot-pink" />
        <h3>{RELATED_LABELS[tableKey] || tableKey}</h3>
        {rows.length > 0 && <span className="cv-section-count">{rows.length}</span>}
      </div>

      {rows.length === 0 ? (
        <div className="cv-section-empty">No Data</div>
      ) : (
        <div className="sp-line-items-table">
          <div className="sp-line-row sp-line-head sp-line-head-view cv-related-row">
            <div>Number</div>
            <div>Status</div>
            <div>Date</div>
            <div>Total</div>
          </div>
          {rows.map((r) => (
            <div className="sp-line-row sp-line-row-view cv-related-row" key={r.id}>
              <div>{r.number || `#${r.id}`}</div>
              <div>{r.status || "--"}</div>
              <div>{formatDate(r.date)}</div>
              <div>{money(r.total)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  ));

  return (
    <div className="cv-page pj-page">
      <div className="cv-breadcrumb">
        <button className="cv-back-link" onClick={onBack}>All {config.label}</button>
        <span className="cv-breadcrumb-sep">›</span>
        <span className="cv-breadcrumb-current">{record.number || record.name || `#${record.id}`}</span>
      </div>

      <div className="cv-toolbar">
        <h2>{record.number || record.name || `#${record.id}`}</h2>
        <div className="cv-toolbar-actions" style={{ display: "flex", gap: 10 }}>
          {config.documentStyle && (
            <button className="btn-outline" onClick={handlePrint}>Print</button>
          )}
          <button className="btn-outline" onClick={onDelete}>Delete</button>
          <button className="btn-primary" onClick={onEdit}>Edit</button>
        </div>
      </div>

      {config.documentStyle ? (
        // Document-style entities (Quotes/Invoices) render as one continuous
        // sheet - letterhead, details, line items and totals all live in a
        // single card instead of separate floating cards, the way a real
        // document reads. GST-specific bits (GSTIN lines, tax breakdown)
        // only show when config.showGst is true - Quotes are pre-tax
        // estimates for a service business, so they skip that section.
        <div className="cv-invoice-paper" ref={invoiceRef}>
          <div className="inv-top">
            <div className="inv-brand">
              {logoUrl ? (
                <img src={logoUrl} alt="" className="inv-logo" />
              ) : (
                // Matches Sidebar.jsx's .sb-mark exactly (gradient square +
                // first letter) so the invoice uses the same brand mark as
                // the app itself instead of sitting blank until someone
                // uploads a logo file in Settings.
                <div className="inv-logo-mark">
                  <span className="inv-logo-letter">{COMPANY_INFO.name.charAt(0).toUpperCase()}</span>
                </div>
              )}
              <div className="inv-brand-text">
                <div className="inv-company-name">{COMPANY_INFO.name}</div>
                <div className="inv-company-line">{COMPANY_INFO.address}</div>
                {COMPANY_INFO.phone && <div className="inv-company-line">{COMPANY_INFO.phone}</div>}
                {COMPANY_INFO.website && <div className="inv-company-line">{COMPANY_INFO.website}</div>}
                {config.showGst && <div className="inv-company-line">GSTIN: {COMPANY_INFO.gstin}</div>}
              </div>
            </div>
            <div className="inv-meta">
              <div className="inv-doc-number"># {record.number}</div>
              {config.showGst ? (
                <>
                  <div className="inv-meta-balance-label">Balance Due</div>
                  <div className="inv-meta-balance-amount">{money(balanceDue)}</div>
                </>
              ) : (
                record.status && (
                  <span className="sp-badge inv-meta-status" style={{ color: badgeStyle(record.status).color, background: badgeStyle(record.status).bg }}>
                    {record.status}
                  </span>
                )
              )}
            </div>
          </div>

          <div className="inv-parties">
            <div className="inv-party">
              <div className="inv-party-label">{config.showGst ? "Bill To" : "Prepared For"}</div>
              <div className="inv-party-name">{clientName}</div>
              {record.billing_address && <div className="inv-party-line">{record.billing_address}</div>}
              {config.showGst && <div className="inv-party-line">GSTIN: {record.gstin || "--"}</div>}
              {config.showGst && <div className="inv-party-line">Place of Supply: {record.place_of_supply || "--"}</div>}
              {config.showGst && record.gst_treatment && <div className="inv-party-line">{record.gst_treatment}</div>}
            </div>
            <div className="inv-dates">
              <div className="inv-date-row">
                <span>{config.showGst ? "Invoice Date" : "Date"}</span>
                <span>{formatDate(record.date)}</span>
              </div>
              <div className="inv-date-row">
                <span>{config.showGst ? "Due Date" : "Valid Until"}</span>
                <span>{formatDate(record.due_date)}</span>
              </div>
              {config.showGst && record.status && (
                <div className="inv-date-row">
                  <span>Status</span>
                  <span className="sp-badge" style={{ color: badgeStyle(record.status).color, background: badgeStyle(record.status).bg }}>
                    {record.status}
                  </span>
                </div>
              )}
            </div>
          </div>

          {extraFields.length > 0 && (
            <div className="cv-invoice-section">
              {fieldsGrid(extraFields)}
            </div>
          )}

          {config.hasLineItems && (
            <div className="cv-invoice-section">
              <div className="cv-section-head">
                <span className="cv-dot cv-dot-pink" />
                <h3>Line Items</h3>
                {(record.line_items || []).length > 0 && (
                  <span className="cv-section-count">{record.line_items.length}</span>
                )}
              </div>
              {templateItemsBlock}
              {templateTotalsBlock}
              {config.showGst && (
                <div className="inv-balance-banner">
                  <span>Balance Due</span>
                  <span>{money(balanceDue)}</span>
                </div>
              )}
            </div>
          )}

          {record.notes && (
            <div className="cv-invoice-section">
              <div className="inv-notes-title">Notes</div>
              <div className="inv-notes-text">{record.notes}</div>
            </div>
          )}

          {relatedBlock}
        </div>
      ) : (
        <div className="cv-layout">
          <div className="cv-main-col">
            <div className="cv-card">{fieldsGrid(config.fields || [])}</div>

            {config.hasLineItems && (
              <div className="cv-section">
                <div className="cv-section-head">
                  <span className="cv-dot cv-dot-pink" />
                  <h3>Line Items</h3>
                  {(record.line_items || []).length > 0 && (
                    <span className="cv-section-count">{record.line_items.length}</span>
                  )}
                </div>
                {lineItemsBlock}
              </div>
            )}

            {relatedEntries.map(([tableKey, rows]) => (
              <div className="cv-section" key={tableKey}>
                <div className="cv-section-head">
                  <span className="cv-dot cv-dot-pink" />
                  <h3>{RELATED_LABELS[tableKey] || tableKey}</h3>
                  {rows.length > 0 && <span className="cv-section-count">{rows.length}</span>}
                </div>
                {rows.length === 0 ? (
                  <div className="cv-section-empty">No Data</div>
                ) : (
                  <div className="sp-line-items-table">
                    <div className="sp-line-row sp-line-head sp-line-head-view cv-related-row">
                      <div>Number</div>
                      <div>Status</div>
                      <div>Date</div>
                      <div>Total</div>
                    </div>
                    {rows.map((r) => (
                      <div className="sp-line-row sp-line-row-view cv-related-row" key={r.id}>
                        <div>{r.number || `#${r.id}`}</div>
                        <div>{r.status || "--"}</div>
                        <div>{formatDate(r.date)}</div>
                        <div>{money(r.total)}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="cv-side-col">
            <div className="cv-sidebar">
              <div className="cv-field">
                <span className="cv-label">Created At</span>
                <span className="cv-value">{formatDate(record.created_at)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GenericView;