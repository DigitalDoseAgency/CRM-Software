// Shared column/field builders so the document entities (Quotes, Sales
// Orders, Invoices, Delivery Orders, Return Orders, Credit Notes, Purchase
// Orders, Receipt Orders, Bills, Bill Credits, Transfer Orders, Inventory
// Adjustments) don't need their config hand-duplicated.

const CONTACTS_ENDPOINT = "/api/contacts";
const OPPORTUNITIES_ENDPOINT = "/api/opportunities";

// TODO: fill in your actual registered details - shown on the Quote/Invoice
// detail page for a proper Indian tax-invoice header. Not wired to any DB
// table since it's your own company info, not a record.
// TODO: GSTIN below is a FAKE placeholder (correctly formatted, state code
// 27 = Maharashtra) - swap in your real GSTIN before sending any invoice to
// an actual client. A tax invoice with an invalid GSTIN is a compliance
// problem, not just a cosmetic one.
export const COMPANY_INFO = {
  name: "DigitalDose",
  gstin: "27AAAAA0000A1Z5",
  state: "Maharashtra",
  address: "Mumbai, Maharashtra, India",
  website: "www.digitaldose.in",
  phone: "+91 8104845843",
};

export const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat",
  "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh",
  "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab",
  "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh",
  "Uttarakhand", "West Bengal", "Andaman and Nicobar Islands", "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir", "Ladakh",
  "Lakshadweep", "Puducherry",
];

const GST_TREATMENT_OPTIONS = [
  "Registered Business - Regular", "Registered Business - Composition",
  "Unregistered Business", "Consumer", "Overseas", "SEZ",
];

const money = (key, label) => ({ key, label, type: "currency" });
const badge = (key, label) => ({ key, label, type: "badge" });
const dateCol = (key, label) => ({ key, label, type: "date" });

const documentColumns = (partyKey, partyLabel, partyEndpoint) => [
  { key: "number", label: "Number" },
  { key: partyKey, label: partyLabel, type: "party", partyEndpoint },
  badge("status", "Status"),
  dateCol("date", "Date"),
  money("total", "Total"),
];

// predecessorField: e.g. { name: "quote_id", label: "Quote", type: "party-select", partyEndpoint: "/api/sales/quotes" }
// Pass null for entities with no predecessor in the document chain.
const documentFields = (partyField, partyLabel, partyEndpoint, statusOptions, extra = [], predecessorField = null) => [
  { name: "number", label: "Number", type: "text", required: true },
  { name: partyField, label: partyLabel, type: "party-select", partyEndpoint },
  ...(predecessorField ? [predecessorField] : []),
  { name: "opportunity_id", label: "Opportunity", type: "party-select", partyEndpoint: OPPORTUNITIES_ENDPOINT },
  { name: "date", label: "Date", type: "date" },
  { name: "due_date", label: "Due / Expiry Date", type: "date" },
  { name: "status", label: "Status", type: "select", options: statusOptions },
  { name: "billing_contact_id", label: "Billing Contact", type: "party-select", partyEndpoint: CONTACTS_ENDPOINT },
  { name: "shipping_contact_id", label: "Shipping Contact", type: "party-select", partyEndpoint: CONTACTS_ENDPOINT },
  { name: "billing_address", label: "Billing Address", type: "textarea" },
  { name: "shipping_address", label: "Shipping Address", type: "textarea" },
  { name: "shipping_charge", label: "Shipping Charge", type: "number" },
  { name: "shipping_provider", label: "Shipping Provider", type: "text" },
  { name: "discount", label: "Discount", type: "number" },
  { name: "tax_rate", label: "Tax Rate (%)", type: "number" },
  ...extra,
  { name: "notes", label: "Notes", type: "textarea" },
];

const QUOTE_LINK = { name: "quote_id", label: "Quote", type: "party-select", partyEndpoint: "/api/sales/quotes" };
const PO_LINK = { name: "purchase_order_id", label: "Purchase Order", type: "party-select", partyEndpoint: "/api/sales/purchase-orders" };

export const SALES_PURCHASES_CONFIG = {
  products: {
    label: "Products", singularLabel: "Product", group: "Sales",
    description: "Catalog of items you sell and stock.",
    endpoint: "products",
    columns: [
      { key: "name", label: "Name" },
      { key: "sku", label: "SKU" },
      { key: "category", label: "Category" },
      money("unit_price", "Price"),
      badge("status", "Status"),
    ],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "sku", label: "SKU", type: "text" },
      { name: "category", label: "Category", type: "text" },
      { name: "unit", label: "Unit", type: "text" },
      { name: "unit_price", label: "Unit Price", type: "number" },
      { name: "cost_price", label: "Cost Price", type: "number" },
      { name: "status", label: "Status", type: "select", options: ["Active", "Inactive", "Discontinued"] },
      { name: "description", label: "Description", type: "textarea" },
    ],
  },

  quotes: {
    label: "Quotes", singularLabel: "Quote", group: "Sales",
    description: "Price quotes sent to prospective customers.",
    // Quotes are pre-tax estimates for a service business - no GST/HSN-SAC
    // compliance data belongs here, that only applies once a Quote becomes
    // an Invoice. documentStyle keeps the polished single-sheet layout;
    // showGst/showTax being false is what actually removes the tax section.
    endpoint: "quotes", hasLineItems: true, documentStyle: true, showGst: false, showTax: false, showHsnSac: false,
    columns: [
      { key: "number", label: "Number" },
      { key: "account_id", label: "Account", type: "party", partyEndpoint: "/api/accounts" },
      badge("status", "Status"),
      dateCol("date", "Date"),
      dateCol("due_date", "Valid Until"),
      money("total", "Total"),
    ],
    fields: [
      { name: "number", label: "Quote #", type: "text", required: true },
      { name: "account_id", label: "Client", type: "party-select", partyEndpoint: "/api/accounts" },
      { name: "opportunity_id", label: "Opportunity", type: "party-select", partyEndpoint: OPPORTUNITIES_ENDPOINT },
      { name: "date", label: "Date", type: "date" },
      { name: "due_date", label: "Valid Until", type: "date" },
      { name: "status", label: "Status", type: "select", options: ["Draft", "Sent", "Accepted", "Declined", "Expired"] },
      { name: "billing_contact_id", label: "Contact Person", type: "party-select", partyEndpoint: CONTACTS_ENDPOINT },
      { name: "billing_address", label: "Client Address", type: "textarea" },
      { name: "discount", label: "Discount", type: "number" },
      { name: "notes", label: "Terms & Notes", type: "textarea" },
    ],
  },

  "sales-orders": {
    label: "Sales Orders", singularLabel: "Sales Order", group: "Sales",
    description: "Confirmed orders placed by customers.",
    endpoint: "sales-orders", hasLineItems: true,
    columns: documentColumns("account_id", "Account", "/api/accounts"),
    fields: documentFields("account_id", "Account", "/api/accounts", ["Draft", "Confirmed", "Fulfilled", "Cancelled"], [], QUOTE_LINK),
  },

  invoices: {
    label: "Invoices", singularLabel: "Invoice", group: "Sales",
    description: "Bills sent to customers for delivered goods or services.",
    endpoint: "invoices", hasLineItems: true, documentStyle: true, showGst: true, showHsnSac: true,
    columns: [
      { key: "number", label: "Number" },
      { key: "account_id", label: "Account", type: "party", partyEndpoint: "/api/accounts" },
      badge("status", "Status"),
      dateCol("date", "Date"),
      { key: "place_of_supply", label: "Place of Supply" },
      money("total", "Total"),
    ],
    fields: [
      { name: "number", label: "Invoice #", type: "text", required: true },
      { name: "account_id", label: "Client", type: "party-select", partyEndpoint: "/api/accounts" },
      { name: "date", label: "Invoice Date", type: "date" },
      { name: "due_date", label: "Due Date", type: "date" },
      { name: "status", label: "Status", type: "select", options: ["Draft", "Sent", "Paid", "Overdue", "Cancelled"] },
      { name: "billing_address", label: "Client Address", type: "textarea" },
      // --- Tax profile (GST) ---
      { name: "gstin", label: "Client GSTIN", type: "text" },
      { name: "place_of_supply", label: "Place of Supply", type: "select", options: INDIAN_STATES, required: true },
      { name: "gst_treatment", label: "GST Treatment", type: "select", options: GST_TREATMENT_OPTIONS },
      // ---
      { name: "discount", label: "Discount", type: "number" },
      { name: "notes", label: "Terms & Notes", type: "textarea" },
    ],
  },

  "delivery-orders": {
    label: "Delivery Orders", singularLabel: "Delivery Order", group: "Sales",
    description: "Shipment records for fulfilling sales orders.",
    endpoint: "delivery-orders", hasLineItems: true,
    columns: documentColumns("account_id", "Account", "/api/accounts"),
    fields: documentFields("account_id", "Account", "/api/accounts", ["Pending", "Shipped", "Delivered", "Cancelled"], [], QUOTE_LINK),
  },

  "return-orders": {
    label: "Return Orders", singularLabel: "Return Order", group: "Sales",
    description: "Customer return requests.",
    endpoint: "return-orders", hasLineItems: true,
    columns: documentColumns("account_id", "Account", "/api/accounts"),
    fields: documentFields("account_id", "Account", "/api/accounts", ["Requested", "Approved", "Received", "Rejected"]),
  },

  "credit-notes": {
    label: "Credit Notes", singularLabel: "Credit Note", group: "Sales",
    description: "Credits issued to customers against invoices.",
    endpoint: "credit-notes", hasLineItems: true,
    columns: documentColumns("account_id", "Account", "/api/accounts"),
    fields: documentFields("account_id", "Account", "/api/accounts", ["Draft", "Issued", "Applied"], [], QUOTE_LINK),
  },

  suppliers: {
    label: "Suppliers", singularLabel: "Supplier", group: "Purchases",
    description: "Vendors you purchase goods and services from.",
    endpoint: "suppliers",
    columns: [
      { key: "name", label: "Name" },
      { key: "email", label: "Email" },
      { key: "phone", label: "Phone" },
      badge("status", "Status"),
    ],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "email", label: "Email", type: "text" },
      { name: "phone", label: "Phone", type: "text" },
      { name: "status", label: "Status", type: "select", options: ["Active", "Inactive"] },
      { name: "address", label: "Address", type: "textarea" },
    ],
  },

  "purchase-orders": {
    label: "Purchase Orders", singularLabel: "Purchase Order", group: "Purchases",
    description: "Orders placed with suppliers.",
    endpoint: "purchase-orders", hasLineItems: true,
    columns: documentColumns("supplier_id", "Supplier", "/api/sales/suppliers"),
    fields: documentFields("supplier_id", "Supplier", "/api/sales/suppliers", ["Draft", "Sent", "Confirmed", "Received", "Cancelled"]),
  },

  "receipt-orders": {
    label: "Receipt Orders", singularLabel: "Receipt Order", group: "Purchases",
    description: "Goods received against purchase orders.",
    endpoint: "receipt-orders", hasLineItems: true,
    columns: documentColumns("supplier_id", "Supplier", "/api/sales/suppliers"),
    fields: documentFields("supplier_id", "Supplier", "/api/sales/suppliers", ["Pending", "Received", "Cancelled"], [], PO_LINK),
  },

  bills: {
    label: "Bills", singularLabel: "Bill", group: "Purchases",
    description: "Bills received from suppliers.",
    endpoint: "bills", hasLineItems: true,
    columns: documentColumns("supplier_id", "Supplier", "/api/sales/suppliers"),
    fields: documentFields("supplier_id", "Supplier", "/api/sales/suppliers", ["Draft", "Unpaid", "Paid", "Overdue"], [], PO_LINK),
  },

  "bill-credits": {
    label: "Bill Credits", singularLabel: "Bill Credit", group: "Purchases",
    description: "Credits received from suppliers against bills.",
    endpoint: "bill-credits", hasLineItems: true,
    columns: documentColumns("supplier_id", "Supplier", "/api/sales/suppliers"),
    fields: documentFields("supplier_id", "Supplier", "/api/sales/suppliers", ["Draft", "Issued", "Applied"], [], PO_LINK),
  },

  payments: {
    label: "Payments", singularLabel: "Payment", group: "Finance",
    description: "Money received from customers or paid to suppliers.",
    endpoint: "payments",
    columns: [
      { key: "number", label: "Number" },
      badge("direction", "Direction"),
      { key: "party_type", label: "Party Type" },
      money("amount", "Amount"),
      badge("status", "Status"),
      dateCol("date", "Date"),
    ],
    fields: [
      { name: "number", label: "Number", type: "text", required: true },
      { name: "direction", label: "Direction", type: "select", options: ["Received", "Made"] },
      { name: "party_type", label: "Party Type", type: "select", options: ["Account", "Supplier"] },
      { name: "party_id", label: "Party ID", type: "number" },
      { name: "amount", label: "Amount", type: "number" },
      { name: "date", label: "Date", type: "date" },
      { name: "method", label: "Method", type: "text" },
      { name: "status", label: "Status", type: "select", options: ["Pending", "Completed", "Failed", "Refunded"] },
      { name: "notes", label: "Notes", type: "textarea" },
    ],
  },

  "payment-requests": {
    label: "Payment Requests", singularLabel: "Payment Request", group: "Finance",
    description: "Outstanding requests for payment sent to customers.",
    endpoint: "payment-requests",
    columns: [
      { key: "number", label: "Number" },
      { key: "account_id", label: "Account", type: "party", partyEndpoint: "/api/accounts" },
      money("amount", "Amount"),
      dateCol("due_date", "Due Date"),
      badge("status", "Status"),
    ],
    fields: [
      { name: "number", label: "Number", type: "text", required: true },
      { name: "account_id", label: "Account", type: "party-select", partyEndpoint: "/api/accounts" },
      { name: "amount", label: "Amount", type: "number" },
      { name: "due_date", label: "Due Date", type: "date" },
      { name: "status", label: "Status", type: "select", options: ["Pending", "Sent", "Paid", "Cancelled"] },
      { name: "notes", label: "Notes", type: "textarea" },
    ],
  },

  subscriptions: {
    label: "Subscriptions", singularLabel: "Subscription", group: "Subscription",
    description: "Recurring billing agreements with customers.",
    endpoint: "subscriptions",
    columns: [
      { key: "number", label: "Number" },
      { key: "account_id", label: "Account", type: "party", partyEndpoint: "/api/accounts" },
      { key: "product_id", label: "Product", type: "party", partyEndpoint: "/api/sales/products" },
      { key: "billing_cycle", label: "Billing Cycle" },
      badge("status", "Status"),
    ],
    fields: [
      { name: "number", label: "Number", type: "text", required: true },
      { name: "account_id", label: "Account", type: "party-select", partyEndpoint: "/api/accounts" },
      { name: "product_id", label: "Product", type: "party-select", partyEndpoint: "/api/sales/products" },
      { name: "start_date", label: "Start Date", type: "date" },
      { name: "end_date", label: "End Date", type: "date" },
      { name: "billing_cycle", label: "Billing Cycle", type: "select", options: ["Monthly", "Quarterly", "Yearly"] },
      { name: "amount", label: "Amount", type: "number" },
      { name: "status", label: "Status", type: "select", options: ["Active", "Paused", "Cancelled", "Expired"] },
    ],
  },

  "transfer-orders": {
    label: "Transfer Orders", singularLabel: "Transfer Order", group: "Inventory",
    description: "Stock moved between warehouses.",
    endpoint: "transfer-orders", hasLineItems: true,
    columns: documentColumns("from_warehouse_id", "From Warehouse", "/api/sales/warehouses"),
    fields: documentFields(
      "from_warehouse_id", "From Warehouse", "/api/sales/warehouses",
      ["Draft", "In Transit", "Completed", "Cancelled"],
      [{ name: "to_warehouse_id", label: "To Warehouse", type: "party-select", partyEndpoint: "/api/sales/warehouses" }]
    ),
  },

  "inventory-adjustments": {
    label: "Inventory Adjustments", singularLabel: "Inventory Adjustment", group: "Inventory",
    description: "Manual stock corrections at a warehouse.",
    endpoint: "inventory-adjustments", hasLineItems: true,
    columns: documentColumns("warehouse_id", "Warehouse", "/api/sales/warehouses"),
    fields: documentFields("warehouse_id", "Warehouse", "/api/sales/warehouses", ["Draft", "Applied"]),
  },

  warehouses: {
    label: "Warehouses", singularLabel: "Warehouse", group: "Inventory",
    description: "Physical or virtual stock locations.",
    endpoint: "warehouses",
    columns: [
      { key: "name", label: "Name" },
      { key: "address", label: "Address" },
      badge("status", "Status"),
    ],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "status", label: "Status", type: "select", options: ["Active", "Inactive"] },
      { name: "address", label: "Address", type: "textarea" },
    ],
  },

  "inventory-numbers": {
    label: "Inventory Numbers", singularLabel: "Inventory Number", group: "Inventory",
    description: "Serial or batch numbers tracked per product.",
    endpoint: "inventory-numbers",
    columns: [
      { key: "product_id", label: "Product", type: "party", partyEndpoint: "/api/sales/products" },
      { key: "warehouse_id", label: "Warehouse", type: "party", partyEndpoint: "/api/sales/warehouses" },
      { key: "serial_number", label: "Serial Number" },
      { key: "quantity", label: "Quantity" },
      badge("status", "Status"),
    ],
    fields: [
      { name: "product_id", label: "Product", type: "party-select", partyEndpoint: "/api/sales/products", required: true },
      { name: "warehouse_id", label: "Warehouse", type: "party-select", partyEndpoint: "/api/sales/warehouses" },
      { name: "serial_number", label: "Serial Number", type: "text" },
      { name: "quantity", label: "Quantity", type: "number" },
      { name: "status", label: "Status", type: "select", options: ["Available", "Reserved", "Sold", "Damaged"] },
    ],
  },

  "inventory-transactions": {
    label: "Inventory Transactions", singularLabel: "Inventory Transaction", group: "Inventory",
    description: "Log of every stock movement.",
    endpoint: "inventory-transactions",
    columns: [
      { key: "product_id", label: "Product", type: "party", partyEndpoint: "/api/sales/products" },
      { key: "warehouse_id", label: "Warehouse", type: "party", partyEndpoint: "/api/sales/warehouses" },
      badge("type", "Type"),
      { key: "quantity", label: "Quantity" },
      dateCol("date", "Date"),
    ],
    fields: [
      { name: "product_id", label: "Product", type: "party-select", partyEndpoint: "/api/sales/products", required: true },
      { name: "warehouse_id", label: "Warehouse", type: "party-select", partyEndpoint: "/api/sales/warehouses" },
      { name: "type", label: "Type", type: "select", options: ["In", "Out", "Adjustment", "Transfer"] },
      { name: "quantity", label: "Quantity", type: "number" },
      { name: "reference_type", label: "Reference Type", type: "text" },
      { name: "reference_id", label: "Reference ID", type: "number" },
      { name: "notes", label: "Notes", type: "textarea" },
    ],
  },
};