from datetime import datetime
from extensions import db


# ---------------------------------------------------------------------------
# Shared line items table (polymorphic: one table serves every document type)
# ---------------------------------------------------------------------------

class LineItem(db.Model):
    __tablename__ = "sales_purchase_line_items"

    id = db.Column(db.Integer, primary_key=True)
    document_type = db.Column(db.String(40), nullable=False)   # e.g. "quotes", "invoices"
    document_id = db.Column(db.Integer, nullable=False)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id", ondelete="SET NULL"))
    description = db.Column(db.String(300))
    hsn_sac_code = db.Column(db.String(20))
    quantity = db.Column(db.Numeric(14, 2), default=1)
    unit_price = db.Column(db.Numeric(14, 2), default=0)
    line_total = db.Column(db.Numeric(14, 2), default=0)
    sort_order = db.Column(db.Integer, default=0)

    def to_dict(self):
        return {
            "id": self.id,
            "product_id": self.product_id,
            "description": self.description,
            "hsn_sac_code": self.hsn_sac_code,
            "quantity": float(self.quantity) if self.quantity is not None else 0,
            "unit_price": float(self.unit_price) if self.unit_price is not None else 0,
            "line_total": float(self.line_total) if self.line_total is not None else 0,
            "sort_order": self.sort_order,
        }


# ---------------------------------------------------------------------------
# Related-records lookup: which child tables reference a given document, and
# via which foreign key. Drives the "Sales Orders" / "Invoices" style related
# lists on a Quote's detail page, and "Receipt Orders" / "Bills" on a
# Purchase Order's. Queried via Core (db.metadata) rather than the ORM
# classes so this works regardless of class definition order below.
# ---------------------------------------------------------------------------

RELATED_CHILDREN = {
    "quotes": [("sales_orders", "quote_id"), ("invoices", "quote_id")],
    "purchase_orders": [("receipt_orders", "purchase_order_id"), ("bills", "purchase_order_id")],
}


def _related_children(table_name, doc_id):
    results = {}
    for child_table, fk_col in RELATED_CHILDREN.get(table_name, []):
        tbl = db.metadata.tables.get(child_table)
        if tbl is None:
            continue
        rows = db.session.execute(
            db.select(tbl.c.id, tbl.c.number, tbl.c.status, tbl.c.date, tbl.c.total)
            .where(tbl.columns[fk_col] == doc_id)
            .order_by(tbl.c.id.desc())
        ).all()
        results[child_table] = [
            {
                "id": r.id,
                "number": r.number,
                "status": r.status,
                "date": r.date.isoformat() if r.date else None,
                "total": float(r.total) if r.total is not None else 0,
            }
            for r in rows
        ]
    return results


# ---------------------------------------------------------------------------
# Generic "document" model factory
# Used for every entity shaped like: number + party + date + status + line
# items + total (Quotes, Sales Orders, Invoices, Delivery Orders, Return
# Orders, Credit Notes, Purchase Orders, Receipt Orders, Bills, Bill Credits,
# Transfer Orders, Inventory Adjustments).
#
# Every document also carries: Opportunity link, Billing/Shipping Contact +
# Address, Discount, Shipping Charge + Provider, and computed
# Subtotal / Tax Amount / (grand) Total. Tax is computed at the document
# level against (Subtotal - Discount) - there's no per-line-item tax column.
# ---------------------------------------------------------------------------

def _document_model(class_name, table_name, party_column, party_fk, extra_columns=None, default_status="Draft"):
    extra_columns = extra_columns or {}

    def to_dict(self):
        d = {
            "id": self.id,
            "number": self.number,
            party_column: getattr(self, party_column),
            "date": self.date.isoformat() if self.date else None,
            "due_date": self.due_date.isoformat() if self.due_date else None,
            "status": self.status,
            "notes": self.notes,
            "opportunity_id": self.opportunity_id,
            "billing_contact_id": self.billing_contact_id,
            "shipping_contact_id": self.shipping_contact_id,
            "billing_address": self.billing_address,
            "shipping_address": self.shipping_address,
            "shipping_charge": float(self.shipping_charge) if self.shipping_charge is not None else 0,
            "shipping_provider": self.shipping_provider,
            "discount": float(self.discount) if self.discount is not None else 0,
            "subtotal": float(self.subtotal) if self.subtotal is not None else 0,
            "tax_rate": float(self.tax_rate) if self.tax_rate is not None else 0,
            "tax_amount": float(self.tax_amount) if self.tax_amount is not None else 0,
            "total": float(self.total) if self.total is not None else 0,
            "assigned_user_id": self.assigned_user_id,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
            "line_items": [
                li.to_dict()
                for li in LineItem.query.filter_by(document_type=table_name, document_id=self.id)
                .order_by(LineItem.sort_order)
                .all()
            ],
        }
        for f in extra_columns:
            d[f] = getattr(self, f)
        if table_name in RELATED_CHILDREN:
            d["related"] = _related_children(table_name, self.id)
        return d

    attrs = {
        "__tablename__": table_name,
        "id": db.Column(db.Integer, primary_key=True),
        "number": db.Column(db.String(50), unique=True),
        party_column: db.Column(db.Integer, db.ForeignKey(party_fk, ondelete="SET NULL")),
        "date": db.Column(db.Date),
        "due_date": db.Column(db.Date),
        "status": db.Column(db.String(30), default=default_status),
        "notes": db.Column(db.Text),
        "opportunity_id": db.Column(db.Integer, db.ForeignKey("opportunities.id", ondelete="SET NULL")),
        "billing_contact_id": db.Column(db.Integer, db.ForeignKey("contacts.id", ondelete="SET NULL")),
        "shipping_contact_id": db.Column(db.Integer, db.ForeignKey("contacts.id", ondelete="SET NULL")),
        "billing_address": db.Column(db.Text),
        "shipping_address": db.Column(db.Text),
        "discount": db.Column(db.Numeric(14, 2), default=0),
        "subtotal": db.Column(db.Numeric(14, 2), default=0),
        "tax_rate": db.Column(db.Numeric(6, 2), default=0),
        "tax_amount": db.Column(db.Numeric(14, 2), default=0),
        "shipping_charge": db.Column(db.Numeric(14, 2), default=0),
        "shipping_provider": db.Column(db.String(100)),
        "total": db.Column(db.Numeric(14, 2), default=0),
        "assigned_user_id": db.Column(db.String(36), db.ForeignKey("users.id", ondelete="SET NULL")),
        "created_at": db.Column(db.DateTime, default=datetime.utcnow),
        "updated_at": db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow),
        "to_dict": to_dict,
    }
    attrs.update(extra_columns)
    return type(class_name, (db.Model,), attrs)


# Sales-side documents (party = Account)
def _gst_columns():
    # Each db.Column() must be a fresh instance per table - a Column object
    # can't be attached to two different mapped classes.
    return {
        "gstin": db.Column(db.String(20)),
        "place_of_supply": db.Column(db.String(50)),
        "gst_treatment": db.Column(db.String(50)),
        "cgst_rate": db.Column(db.Numeric(5, 2), default=0),
        "cgst_amount": db.Column(db.Numeric(14, 2), default=0),
        "sgst_rate": db.Column(db.Numeric(5, 2), default=0),
        "sgst_amount": db.Column(db.Numeric(14, 2), default=0),
        "igst_rate": db.Column(db.Numeric(5, 2), default=0),
        "igst_amount": db.Column(db.Numeric(14, 2), default=0),
    }

Quote = _document_model("Quote", "quotes", "account_id", "accounts.id", extra_columns=_gst_columns())
SalesOrder = _document_model(
    "SalesOrder", "sales_orders", "account_id", "accounts.id",
    extra_columns={"quote_id": db.Column(db.Integer, db.ForeignKey("quotes.id", ondelete="SET NULL"))},
)
Invoice = _document_model(
    "Invoice", "invoices", "account_id", "accounts.id",
    extra_columns={
        "quote_id": db.Column(db.Integer, db.ForeignKey("quotes.id", ondelete="SET NULL")),
        **_gst_columns(),
    },
)
DeliveryOrder = _document_model(
    "DeliveryOrder", "delivery_orders", "account_id", "accounts.id",
    extra_columns={"quote_id": db.Column(db.Integer, db.ForeignKey("quotes.id", ondelete="SET NULL"))},
)
ReturnOrder = _document_model("ReturnOrder", "return_orders", "account_id", "accounts.id")
CreditNote = _document_model(
    "CreditNote", "credit_notes", "account_id", "accounts.id",
    extra_columns={"quote_id": db.Column(db.Integer, db.ForeignKey("quotes.id", ondelete="SET NULL"))},
)

# Purchase-side documents (party = Supplier)
PurchaseOrder = _document_model("PurchaseOrder", "purchase_orders", "supplier_id", "suppliers.id")
ReceiptOrder = _document_model(
    "ReceiptOrder", "receipt_orders", "supplier_id", "suppliers.id",
    extra_columns={"purchase_order_id": db.Column(db.Integer, db.ForeignKey("purchase_orders.id", ondelete="SET NULL"))},
)
Bill = _document_model(
    "Bill", "bills", "supplier_id", "suppliers.id",
    extra_columns={"purchase_order_id": db.Column(db.Integer, db.ForeignKey("purchase_orders.id", ondelete="SET NULL"))},
)
BillCredit = _document_model(
    "BillCredit", "bill_credits", "supplier_id", "suppliers.id",
    extra_columns={"purchase_order_id": db.Column(db.Integer, db.ForeignKey("purchase_orders.id", ondelete="SET NULL"))},
)

# Warehouse-side documents
TransferOrder = _document_model(
    "TransferOrder", "transfer_orders", "from_warehouse_id", "warehouses.id",
    extra_columns={"to_warehouse_id": db.Column(db.Integer, db.ForeignKey("warehouses.id", ondelete="SET NULL"))},
)
InventoryAdjustment = _document_model("InventoryAdjustment", "inventory_adjustments", "warehouse_id", "warehouses.id")


# ---------------------------------------------------------------------------
# Master data / simple entities (no line items)
# ---------------------------------------------------------------------------

class Product(db.Model):
    __tablename__ = "products"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(200), nullable=False)
    sku = db.Column(db.String(100), unique=True)
    category = db.Column(db.String(100))
    unit = db.Column(db.String(30))
    unit_price = db.Column(db.Numeric(14, 2), default=0)
    cost_price = db.Column(db.Numeric(14, 2), default=0)
    description = db.Column(db.Text)
    status = db.Column(db.String(30), default="Active")
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id, "name": self.name, "sku": self.sku, "category": self.category,
            "unit": self.unit,
            "unit_price": float(self.unit_price) if self.unit_price is not None else 0,
            "cost_price": float(self.cost_price) if self.cost_price is not None else 0,
            "description": self.description, "status": self.status,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


class Supplier(db.Model):
    __tablename__ = "suppliers"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(200), nullable=False)
    email = db.Column(db.String(150))
    phone = db.Column(db.String(30))
    address = db.Column(db.Text)
    status = db.Column(db.String(30), default="Active")
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id, "name": self.name, "email": self.email, "phone": self.phone,
            "address": self.address, "status": self.status,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


class Warehouse(db.Model):
    __tablename__ = "warehouses"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(200), nullable=False)
    address = db.Column(db.Text)
    status = db.Column(db.String(30), default="Active")
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id, "name": self.name, "address": self.address, "status": self.status,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


class Payment(db.Model):
    __tablename__ = "payments"

    id = db.Column(db.Integer, primary_key=True)
    number = db.Column(db.String(50), unique=True)
    party_type = db.Column(db.String(20))     # "Account" or "Supplier"
    party_id = db.Column(db.Integer)
    direction = db.Column(db.String(20), default="Received")  # Received / Made
    amount = db.Column(db.Numeric(14, 2), default=0)
    date = db.Column(db.Date)
    method = db.Column(db.String(50))
    reference_type = db.Column(db.String(30))
    reference_id = db.Column(db.Integer)
    status = db.Column(db.String(30), default="Completed")
    notes = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id, "number": self.number, "party_type": self.party_type, "party_id": self.party_id,
            "direction": self.direction,
            "amount": float(self.amount) if self.amount is not None else 0,
            "date": self.date.isoformat() if self.date else None,
            "method": self.method, "reference_type": self.reference_type, "reference_id": self.reference_id,
            "status": self.status, "notes": self.notes,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


class PaymentRequest(db.Model):
    __tablename__ = "payment_requests"

    id = db.Column(db.Integer, primary_key=True)
    number = db.Column(db.String(50), unique=True)
    account_id = db.Column(db.Integer, db.ForeignKey("accounts.id", ondelete="SET NULL"))
    amount = db.Column(db.Numeric(14, 2), default=0)
    due_date = db.Column(db.Date)
    status = db.Column(db.String(30), default="Pending")
    notes = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id, "number": self.number, "account_id": self.account_id,
            "amount": float(self.amount) if self.amount is not None else 0,
            "due_date": self.due_date.isoformat() if self.due_date else None,
            "status": self.status, "notes": self.notes,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


class Subscription(db.Model):
    __tablename__ = "subscriptions"

    id = db.Column(db.Integer, primary_key=True)
    number = db.Column(db.String(50), unique=True)
    account_id = db.Column(db.Integer, db.ForeignKey("accounts.id", ondelete="SET NULL"))
    product_id = db.Column(db.Integer, db.ForeignKey("products.id", ondelete="SET NULL"))
    start_date = db.Column(db.Date)
    end_date = db.Column(db.Date)
    billing_cycle = db.Column(db.String(30), default="Monthly")
    amount = db.Column(db.Numeric(14, 2), default=0)
    status = db.Column(db.String(30), default="Active")
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id, "number": self.number, "account_id": self.account_id, "product_id": self.product_id,
            "start_date": self.start_date.isoformat() if self.start_date else None,
            "end_date": self.end_date.isoformat() if self.end_date else None,
            "billing_cycle": self.billing_cycle,
            "amount": float(self.amount) if self.amount is not None else 0,
            "status": self.status,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


class InventoryNumber(db.Model):
    __tablename__ = "inventory_numbers"

    id = db.Column(db.Integer, primary_key=True)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id", ondelete="CASCADE"))
    warehouse_id = db.Column(db.Integer, db.ForeignKey("warehouses.id", ondelete="SET NULL"))
    serial_number = db.Column(db.String(100))
    quantity = db.Column(db.Numeric(14, 2), default=0)
    status = db.Column(db.String(30), default="Available")
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id, "product_id": self.product_id, "warehouse_id": self.warehouse_id,
            "serial_number": self.serial_number,
            "quantity": float(self.quantity) if self.quantity is not None else 0,
            "status": self.status,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


class InventoryTransaction(db.Model):
    __tablename__ = "inventory_transactions"

    id = db.Column(db.Integer, primary_key=True)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id", ondelete="SET NULL"))
    warehouse_id = db.Column(db.Integer, db.ForeignKey("warehouses.id", ondelete="SET NULL"))
    type = db.Column(db.String(20), default="In")  # In / Out / Adjustment / Transfer
    quantity = db.Column(db.Numeric(14, 2), default=0)
    reference_type = db.Column(db.String(30))
    reference_id = db.Column(db.Integer)
    date = db.Column(db.DateTime, default=datetime.utcnow)
    notes = db.Column(db.Text)

    def to_dict(self):
        return {
            "id": self.id, "product_id": self.product_id, "warehouse_id": self.warehouse_id,
            "type": self.type,
            "quantity": float(self.quantity) if self.quantity is not None else 0,
            "reference_type": self.reference_type, "reference_id": self.reference_id,
            "date": self.date.isoformat() if self.date else None,
            "notes": self.notes,
        }