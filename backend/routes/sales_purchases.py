from datetime import datetime
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, verify_jwt_in_request
from sqlalchemy import func

from extensions import db
from utils.permissions import get_current_user, get_role, ADMIN_ROLES
from models.sales_purchases import (
    LineItem,
    Quote, SalesOrder, Invoice, DeliveryOrder, ReturnOrder, CreditNote,
    PurchaseOrder, ReceiptOrder, Bill, BillCredit,
    TransferOrder, InventoryAdjustment,
    Product, Supplier, Warehouse,
    Payment, PaymentRequest, Subscription, InventoryNumber, InventoryTransaction,
)

sales_purchases_bp = Blueprint('sales_purchases_bp', __name__)


@sales_purchases_bp.before_request
def _restrict_sales_purchases_to_admin():
    """The entire Sales & Purchases module (Quotes, Invoices, Sales Orders,
    Products, Suppliers, Payments, Warehouses, everything registered on this
    blueprint) is admin/HR only. Runs before every route below, including
    any entities added to this module in future."""
    if request.method == "OPTIONS":
        return
    verify_jwt_in_request()
    actor, actor_id = get_current_user()
    if get_role(actor) not in ADMIN_ROLES:
        return jsonify({"error": "Only admin or HR can access Sales & Purchases"}), 403

# Fields present on every document entity (Quotes, Sales Orders, Invoices,
# Purchase Orders, Bills, Transfer Orders, etc.) beyond number/party/date/
# due_date/status/notes. Handled generically so every entity gets them
# without per-type wiring.
COMMON_DOCUMENT_FIELDS = [
    "opportunity_id", "billing_contact_id", "shipping_contact_id",
    "billing_address", "shipping_address",
    "discount", "tax_rate", "shipping_charge", "shipping_provider",
]
COMMON_NUMERIC_FIELDS = {"discount", "tax_rate", "shipping_charge"}

# Fields for the GST-enabled entities (Quotes, Invoices) only.
GST_FIELDS = ["gstin", "place_of_supply", "gst_treatment"]

# Your company's registered state - same-state clients get CGST+SGST,
# everyone else gets IGST. Update this if your GST registration ever changes.
HOME_STATE = "Maharashtra"
GST_TOTAL_RATE = 18.0  # split 9% CGST + 9% SGST intra-state, or 18% IGST inter-state


def _compute_gst(taxable, place_of_supply):
    """Returns (cgst_rate, cgst_amount, sgst_rate, sgst_amount, igst_rate, igst_amount, total_tax)."""
    is_home_state = (place_of_supply or "").strip().lower() == HOME_STATE.lower()
    if is_home_state:
        cgst_rate = sgst_rate = GST_TOTAL_RATE / 2
        igst_rate = 0.0
        cgst_amount = round(taxable * (cgst_rate / 100), 2)
        sgst_amount = round(taxable * (sgst_rate / 100), 2)
        igst_amount = 0.0
    else:
        cgst_rate = sgst_rate = 0.0
        igst_rate = GST_TOTAL_RATE
        cgst_amount = sgst_amount = 0.0
        igst_amount = round(taxable * (igst_rate / 100), 2)
    total_tax = round(cgst_amount + sgst_amount + igst_amount, 2)
    return cgst_rate, cgst_amount, sgst_rate, sgst_amount, igst_rate, igst_amount, total_tax


def _parse_date(value):
    if not value:
        return None
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except (ValueError, TypeError):
        return None


# ---------------------------------------------------------------------------
# Generic factory for "document" entities: number + party + date + status +
# line items + total, plus the universal Opportunity/Billing/Shipping/
# Discount/Tax fields and computed Subtotal -> Tax -> Grand Total. Covers
# Quotes, Sales Orders, Invoices, Delivery Orders, Return Orders, Credit
# Notes, Purchase Orders, Receipt Orders, Bills, Bill Credits, Transfer
# Orders, Inventory Adjustments.
# ---------------------------------------------------------------------------

def register_document_routes(bp, model, endpoint, party_field, extra_fields=None, has_line_items=True, gst_enabled=False):
    extra_fields = extra_fields or []
    table_name = model.__tablename__

    def list_view():
        query = model.query
        status = request.args.get("status")
        if status:
            query = query.filter(model.status == status)
        search = request.args.get("search")
        if search:
            query = query.filter(model.number.ilike(f"%{search}%"))
        items = query.order_by(model.id.desc()).all()
        return jsonify([i.to_dict() for i in items]), 200

    def get_view(item_id):
        item = model.query.get_or_404(item_id)
        return jsonify(item.to_dict()), 200

    def create_view():
        data = request.get_json() or {}
        kwargs = {
            "number": data.get("number"),
            party_field: data.get(party_field) or None,
            "date": _parse_date(data.get("date")),
            "due_date": _parse_date(data.get("due_date")),
            "status": data.get("status") or "Draft",
            "notes": data.get("notes"),
            "assigned_user_id": data.get("assigned_user_id") or get_jwt_identity(),
        }
        for f in COMMON_DOCUMENT_FIELDS:
            raw = data.get(f)
            if f in COMMON_NUMERIC_FIELDS:
                kwargs[f] = float(raw or 0)
            else:
                kwargs[f] = raw or None
        if gst_enabled:
            for f in GST_FIELDS:
                kwargs[f] = data.get(f) or None
        for f in extra_fields:
            kwargs[f] = data.get(f) or None

        item = model(**kwargs)
        db.session.add(item)
        db.session.flush()  # assign item.id before line items reference it

        subtotal = 0
        if has_line_items:
            for idx, li in enumerate(data.get("line_items", [])):
                qty = float(li.get("quantity") or 0)
                price = float(li.get("unit_price") or 0)
                line_total = qty * price
                subtotal += line_total
                db.session.add(LineItem(
                    document_type=table_name,
                    document_id=item.id,
                    product_id=li.get("product_id") or None,
                    description=li.get("description"),
                    hsn_sac_code=li.get("hsn_sac_code") or None,
                    quantity=qty,
                    unit_price=price,
                    line_total=line_total,
                    sort_order=idx,
                ))

        taxable = max(subtotal - kwargs["discount"], 0)
        if gst_enabled:
            cgst_rate, cgst_amount, sgst_rate, sgst_amount, igst_rate, igst_amount, tax_amount = _compute_gst(
                taxable, kwargs.get("place_of_supply")
            )
            item.cgst_rate, item.cgst_amount = cgst_rate, cgst_amount
            item.sgst_rate, item.sgst_amount = sgst_rate, sgst_amount
            item.igst_rate, item.igst_amount = igst_rate, igst_amount
            item.tax_rate = cgst_rate + sgst_rate + igst_rate
        else:
            tax_amount = round(taxable * (kwargs["tax_rate"] / 100), 2)
        grand_total = round(taxable + tax_amount + kwargs["shipping_charge"], 2)

        item.subtotal = round(subtotal, 2)
        item.tax_amount = tax_amount
        item.total = grand_total
        db.session.commit()
        return jsonify(item.to_dict()), 201

    def update_view(item_id):
        item = model.query.get_or_404(item_id)
        data = request.get_json() or {}

        if "number" in data: item.number = data["number"]
        if party_field in data: setattr(item, party_field, data[party_field] or None)
        if "date" in data: item.date = _parse_date(data["date"])
        if "due_date" in data: item.due_date = _parse_date(data["due_date"])
        if "status" in data: item.status = data["status"]
        if "notes" in data: item.notes = data["notes"]
        for f in COMMON_DOCUMENT_FIELDS:
            if f in data:
                raw = data.get(f)
                setattr(item, f, float(raw or 0) if f in COMMON_NUMERIC_FIELDS else (raw or None))
        if gst_enabled:
            for f in GST_FIELDS:
                if f in data: setattr(item, f, data[f] or None)
        for f in extra_fields:
            if f in data: setattr(item, f, data[f] or None)

        if has_line_items and "line_items" in data:
            LineItem.query.filter_by(document_type=table_name, document_id=item.id).delete()
            subtotal = 0
            for idx, li in enumerate(data.get("line_items", [])):
                qty = float(li.get("quantity") or 0)
                price = float(li.get("unit_price") or 0)
                line_total = qty * price
                subtotal += line_total
                db.session.add(LineItem(
                    document_type=table_name,
                    document_id=item.id,
                    product_id=li.get("product_id") or None,
                    description=li.get("description"),
                    hsn_sac_code=li.get("hsn_sac_code") or None,
                    quantity=qty,
                    unit_price=price,
                    line_total=line_total,
                    sort_order=idx,
                ))
        else:
            subtotal = float(item.subtotal or 0)

        # Recompute whenever line items, discount, place of supply, or
        # shipping could have changed.
        taxable = max(subtotal - float(item.discount or 0), 0)
        if gst_enabled:
            cgst_rate, cgst_amount, sgst_rate, sgst_amount, igst_rate, igst_amount, tax_amount = _compute_gst(
                taxable, item.place_of_supply
            )
            item.cgst_rate, item.cgst_amount = cgst_rate, cgst_amount
            item.sgst_rate, item.sgst_amount = sgst_rate, sgst_amount
            item.igst_rate, item.igst_amount = igst_rate, igst_amount
            item.tax_rate = cgst_rate + sgst_rate + igst_rate
        else:
            tax_amount = round(taxable * (float(item.tax_rate or 0) / 100), 2)
        grand_total = round(taxable + tax_amount + float(item.shipping_charge or 0), 2)

        item.subtotal = round(subtotal, 2)
        item.tax_amount = tax_amount
        item.total = grand_total

        item.updated_at = datetime.utcnow()
        db.session.commit()
        return jsonify(item.to_dict()), 200

    def delete_view(item_id):
        item = model.query.get_or_404(item_id)
        if has_line_items:
            LineItem.query.filter_by(document_type=table_name, document_id=item.id).delete()
        db.session.delete(item)
        db.session.commit()
        return jsonify({"message": "Deleted"}), 200

    prefix = f"/{endpoint}"
    bp.add_url_rule(prefix, f"{endpoint}_list", jwt_required()(list_view), methods=["GET"])
    bp.add_url_rule(f"{prefix}/<int:item_id>", f"{endpoint}_get", jwt_required()(get_view), methods=["GET"])
    bp.add_url_rule(prefix, f"{endpoint}_create", jwt_required()(create_view), methods=["POST"])
    bp.add_url_rule(f"{prefix}/<int:item_id>", f"{endpoint}_update", jwt_required()(update_view), methods=["PUT"])
    bp.add_url_rule(f"{prefix}/<int:item_id>", f"{endpoint}_delete", jwt_required()(delete_view), methods=["DELETE"])


# ---------------------------------------------------------------------------
# Generic factory for simple master-data entities: Products, Suppliers,
# Warehouses, Payments, Payment Requests, Subscriptions, Inventory Numbers,
# Inventory Transactions. No line items, no party/status conventions assumed.
# ---------------------------------------------------------------------------

def register_simple_routes(bp, model, endpoint, editable_fields, date_fields=None):
    date_fields = date_fields or []

    def _coerce(field, value):
        return _parse_date(value) if field in date_fields else value

    def list_view():
        items = model.query.order_by(model.id.desc()).all()
        return jsonify([i.to_dict() for i in items]), 200

    def get_view(item_id):
        item = model.query.get_or_404(item_id)
        return jsonify(item.to_dict()), 200

    def create_view():
        data = request.get_json() or {}
        kwargs = {f: _coerce(f, data.get(f)) for f in editable_fields}
        item = model(**kwargs)
        db.session.add(item)
        db.session.commit()
        return jsonify(item.to_dict()), 201

    def update_view(item_id):
        item = model.query.get_or_404(item_id)
        data = request.get_json() or {}
        for f in editable_fields:
            if f in data:
                setattr(item, f, _coerce(f, data[f]))
        if hasattr(item, "updated_at"):
            item.updated_at = datetime.utcnow()
        db.session.commit()
        return jsonify(item.to_dict()), 200

    def delete_view(item_id):
        item = model.query.get_or_404(item_id)
        db.session.delete(item)
        db.session.commit()
        return jsonify({"message": "Deleted"}), 200

    prefix = f"/{endpoint}"
    bp.add_url_rule(prefix, f"{endpoint}_list", jwt_required()(list_view), methods=["GET"])
    bp.add_url_rule(f"{prefix}/<int:item_id>", f"{endpoint}_get", jwt_required()(get_view), methods=["GET"])
    bp.add_url_rule(prefix, f"{endpoint}_create", jwt_required()(create_view), methods=["POST"])
    bp.add_url_rule(f"{prefix}/<int:item_id>", f"{endpoint}_update", jwt_required()(update_view), methods=["PUT"])
    bp.add_url_rule(f"{prefix}/<int:item_id>", f"{endpoint}_delete", jwt_required()(delete_view), methods=["DELETE"])


# ---------------------------------------------------------------------------
# Per-product inventory summary (drives the EspoCRM-style Product detail
# page: quantity totals + per-warehouse breakdown + serial/batch list).
# ---------------------------------------------------------------------------

def register_product_inventory_route(bp):
    def product_inventory_view(product_id):
        product = Product.query.get_or_404(product_id)

        rows = (
            db.session.query(
                InventoryNumber.warehouse_id,
                Warehouse.name,
                InventoryNumber.status,
                func.sum(InventoryNumber.quantity),
            )
            .outerjoin(Warehouse, Warehouse.id == InventoryNumber.warehouse_id)
            .filter(InventoryNumber.product_id == product_id)
            .group_by(InventoryNumber.warehouse_id, Warehouse.name, InventoryNumber.status)
            .all()
        )

        warehouses = {}
        totals = {"available": 0, "reserved": 0, "on_hand": 0}

        for warehouse_id, warehouse_name, status, qty in rows:
            qty = float(qty or 0)
            key = warehouse_id or 0
            if key not in warehouses:
                warehouses[key] = {
                    "warehouse_id": warehouse_id,
                    "name": warehouse_name or "Unassigned",
                    "available": 0,
                    "reserved": 0,
                    "on_hand": 0,
                }
            if status == "Reserved":
                warehouses[key]["reserved"] += qty
                warehouses[key]["on_hand"] += qty
                totals["reserved"] += qty
                totals["on_hand"] += qty
            elif status == "Available":
                warehouses[key]["available"] += qty
                warehouses[key]["on_hand"] += qty
                totals["available"] += qty
                totals["on_hand"] += qty

        inventory_numbers = (
            InventoryNumber.query
            .filter_by(product_id=product_id)
            .order_by(InventoryNumber.id.desc())
            .all()
        )

        return jsonify({
            "product": product.to_dict(),
            "totals": totals,
            "warehouses": list(warehouses.values()),
            "inventory_numbers": [n.to_dict() for n in inventory_numbers],
        }), 200

    bp.add_url_rule(
        "/products/<int:product_id>/inventory",
        "product_inventory",
        jwt_required()(product_inventory_view),
        methods=["GET"],
    )


# ---------------------------------------------------------------------------
# Register all entities
# ---------------------------------------------------------------------------

# Sales documents
register_document_routes(sales_purchases_bp, Quote, "quotes", "account_id", gst_enabled=True)
register_document_routes(sales_purchases_bp, SalesOrder, "sales-orders", "account_id", extra_fields=["quote_id"])
register_document_routes(sales_purchases_bp, Invoice, "invoices", "account_id", extra_fields=["quote_id"], gst_enabled=True)
register_document_routes(sales_purchases_bp, DeliveryOrder, "delivery-orders", "account_id", extra_fields=["quote_id"])
register_document_routes(sales_purchases_bp, ReturnOrder, "return-orders", "account_id")
register_document_routes(sales_purchases_bp, CreditNote, "credit-notes", "account_id", extra_fields=["quote_id"])

# Purchase documents
register_document_routes(sales_purchases_bp, PurchaseOrder, "purchase-orders", "supplier_id")
register_document_routes(sales_purchases_bp, ReceiptOrder, "receipt-orders", "supplier_id", extra_fields=["purchase_order_id"])
register_document_routes(sales_purchases_bp, Bill, "bills", "supplier_id", extra_fields=["purchase_order_id"])
register_document_routes(sales_purchases_bp, BillCredit, "bill-credits", "supplier_id", extra_fields=["purchase_order_id"])

# Warehouse documents
register_document_routes(
    sales_purchases_bp, TransferOrder, "transfer-orders", "from_warehouse_id",
    extra_fields=["to_warehouse_id"],
)
register_document_routes(sales_purchases_bp, InventoryAdjustment, "inventory-adjustments", "warehouse_id")

# Master data
register_simple_routes(sales_purchases_bp, Product, "products",
    ["name", "sku", "category", "unit", "unit_price", "cost_price", "description", "status"])
register_product_inventory_route(sales_purchases_bp)  # extra: GET /products/<id>/inventory
register_simple_routes(sales_purchases_bp, Supplier, "suppliers",
    ["name", "email", "phone", "address", "status"])
register_simple_routes(sales_purchases_bp, Warehouse, "warehouses",
    ["name", "address", "status"])

# Finance / other
register_simple_routes(sales_purchases_bp, Payment, "payments",
    ["number", "party_type", "party_id", "direction", "amount", "date", "method",
     "reference_type", "reference_id", "status", "notes"],
    date_fields=["date"])
register_simple_routes(sales_purchases_bp, PaymentRequest, "payment-requests",
    ["number", "account_id", "amount", "due_date", "status", "notes"],
    date_fields=["due_date"])
register_simple_routes(sales_purchases_bp, Subscription, "subscriptions",
    ["number", "account_id", "product_id", "start_date", "end_date", "billing_cycle", "amount", "status"],
    date_fields=["start_date", "end_date"])
register_simple_routes(sales_purchases_bp, InventoryNumber, "inventory-numbers",
    ["product_id", "warehouse_id", "serial_number", "quantity", "status"])
register_simple_routes(sales_purchases_bp, InventoryTransaction, "inventory-transactions",
    ["product_id", "warehouse_id", "type", "quantity", "reference_type", "reference_id", "notes"])