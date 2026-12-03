// Portal-ready JSON for e-invoicing (IRP schema 1.1) and e-way bills (bulk upload).
//
// Bookwisely does NOT talk to the government systems: these files are prepared so
// they can be uploaded on the e-invoice (IRP) or e-way bill portal, which then
// issue the IRN / e-way bill number. Always review the warnings before uploading.

import mongoose from "mongoose";
import invoice from "../models/invoice.js";
import companymodel from "../models/company.js";
import { Customer } from "../models/customer.js";
import { round2, toNum } from "../utils/invoiceStatus.js";

const GSTIN_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

// Bookwisely unit -> government UQC
const UQC = {
  PCS: "PCS", NOS: "NOS", KG: "KGS", KGS: "KGS", GM: "GMS", LTR: "LTR", MTR: "MTR", BOX: "BOX",
  BAG: "BAG", BAL: "BAL", SET: "SET", HRS: "OTH", OTH: "OTH",
};
const uqc = (u) => UQC[String(u || "").toUpperCase()] || "OTH";

const ddmmyyyy = (d) => {
  const x = new Date(d);
  return `${String(x.getDate()).padStart(2, "0")}/${String(x.getMonth() + 1).padStart(2, "0")}/${x.getFullYear()}`;
};

const stateCode = (gstin, pos) => {
  const fromGst = String(gstin || "").slice(0, 2);
  if (/^\d{2}$/.test(fromGst)) return fromGst;
  const fromPos = String(pos || "").split("-")[0].trim();
  return /^\d{2}$/.test(fromPos) ? fromPos : "";
};

const clean = (v, max) => String(v || "").trim().slice(0, max);

// load the invoice with the live company + customer records (they hold pincode / state)
const loadContext = async (req) => {
  if (!mongoose.isValidObjectId(req.params.id)) return { error: [400, "Invalid invoice id"] };
  const inv = await invoice.findOne({ _id: req.params.id, userId: req.user._id });
  if (!inv) return { error: [404, "Invoice not found"] };
  if (inv.status === "cancelled") return { error: [400, "Cancelled invoices cannot be exported"] };

  const company = inv.company?.companyId ? await companymodel.findOne({ _id: inv.company.companyId, userId: req.user._id }) : null;
  const customer = inv.customer?.customerId ? await Customer.findOne({ _id: inv.customer.customerId, userId: req.user._id }) : null;
  return { inv, company, customer };
};

const party = (snapshot, live, kind) => {
  const gstin = kind === "seller" ? snapshot.gst : snapshot.customerGst;
  return {
    gstin: String(gstin || "").trim().toUpperCase(),
    name: clean(snapshot.name, 100),
    addr1: clean(kind === "seller" ? (live?.companyAddress || snapshot.address) : (live?.address?.line1 || snapshot.address), 100),
    city: clean(kind === "seller" ? live?.companyCity : live?.address?.city, 50),
    pin: Number(String(kind === "seller" ? live?.companyPincode : live?.address?.pincode || "").trim()) || 0,
  };
};

// ================= E-INVOICE =================
export const einvoiceJSON = async (req, res) => {
  try {
    const ctx = await loadContext(req);
    if (ctx.error) return res.status(ctx.error[0]).json({ success: false, message: ctx.error[1] });
    const { inv, company, customer } = ctx;

    const warnings = [];
    const seller = party(inv.company, company, "seller");
    const buyer = party(inv.customer, customer, "buyer");
    const sellerState = stateCode(seller.gstin);
    const pos = stateCode("", inv.placeOfSupply) || stateCode(buyer.gstin);
    const inter = sellerState && pos && sellerState !== pos;

    if (!GSTIN_RE.test(seller.gstin)) warnings.push("Your company GSTIN is missing or invalid.");
    if (!GSTIN_RE.test(buyer.gstin)) warnings.push("The customer has no valid GSTIN. E-invoicing applies to B2B sales only.");
    if (!seller.pin || String(seller.pin).length !== 6) warnings.push("Add a 6-digit pincode to your company profile.");
    if (!buyer.pin || String(buyer.pin).length !== 6) warnings.push("Add a 6-digit pincode to the customer.");
    if (!seller.city) warnings.push("Add a city to your company profile.");
    if (!buyer.city) warnings.push("Add a city to the customer.");
    if (!pos) warnings.push("Choose a place of supply on the invoice.");
    if (inv.invoiceNumber.length > 16) warnings.push("Invoice number is longer than the 16 characters the portal allows.");

    const items = inv.items.map((it, i) => {
      const qty = toNum(it.quantity);
      const totAmt = round2(qty * toNum(it.price));
      const tax = round2(it.taxAmount);
      const hsn = String(it.hsnCode || "").trim();
      if (!/^\d{4,8}$/.test(hsn)) warnings.push(`Item ${i + 1} (${it.name}): HSN/SAC must be 4–8 digits.`);
      return {
        SlNo: String(i + 1),
        PrdDesc: clean(it.name, 300),
        IsServc: hsn.startsWith("99") ? "Y" : "N",
        HsnCd: hsn,
        Qty: qty,
        Unit: uqc(it.unit),
        UnitPrice: round2(it.price),
        TotAmt: totAmt,
        Discount: round2(it.discount),
        AssAmt: round2(it.taxable),
        GstRt: toNum(it.gstRate),
        IgstAmt: inter ? tax : 0,
        CgstAmt: inter ? 0 : round2(tax / 2),
        SgstAmt: inter ? 0 : round2(tax / 2),
        CesRt: 0, CesAmt: 0,
        TotItemVal: round2(it.total),
      };
    });

    const json = {
      Version: "1.1",
      TranDtls: { TaxSch: "GST", SupTyp: "B2B", RegRev: "N", IgstOnIntra: "N" },
      DocDtls: { Typ: "INV", No: inv.invoiceNumber, Dt: ddmmyyyy(inv.date || inv.createdAt) },
      SellerDtls: { Gstin: seller.gstin, LglNm: seller.name, Addr1: seller.addr1, Loc: seller.city, Pin: seller.pin, Stcd: sellerState },
      BuyerDtls: { Gstin: buyer.gstin, LglNm: buyer.name, Pos: pos, Addr1: buyer.addr1, Loc: buyer.city, Pin: buyer.pin, Stcd: stateCode(buyer.gstin) || pos },
      ItemList: items,
      ValDtls: {
        AssVal: round2(inv.subTotal),
        CgstVal: round2(inv.cgst), SgstVal: round2(inv.sgst), IgstVal: round2(inv.igst),
        CesVal: 0,
        Discount: 0,
        OthChrg: round2(inv.additionalCharges),
        RndOffAmt: 0,
        TotInvVal: round2(inv.totalAmount),
      },
    };

    res.status(200).json({ success: true, filename: `einvoice-${inv.invoiceNumber.replace(/\//g, "-")}.json`, json, warnings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ================= E-WAY BILL =================
export const ewayBillJSON = async (req, res) => {
  try {
    const ctx = await loadContext(req);
    if (ctx.error) return res.status(ctx.error[0]).json({ success: false, message: ctx.error[1] });
    const { inv, company, customer } = ctx;

    const t = req.body || {};      // transport details from the form
    const warnings = [];
    const seller = party(inv.company, company, "seller");
    const buyer = party(inv.customer, customer, "buyer");
    const fromState = Number(stateCode(seller.gstin)) || 0;
    const pos = Number(stateCode("", inv.placeOfSupply) || stateCode(buyer.gstin)) || 0;
    const toState = Number(stateCode(buyer.gstin) || pos) || 0;
    const inter = fromState && pos && fromState !== pos;

    if (toNum(inv.totalAmount) <= 50000) warnings.push("An e-way bill is normally required only when the consignment value is above ₹50,000.");
    if (!GSTIN_RE.test(seller.gstin)) warnings.push("Your company GSTIN is missing or invalid.");
    if (!seller.pin) warnings.push("Add a pincode to your company profile.");
    if (!buyer.pin) warnings.push("Add a pincode to the customer.");
    if (!(Number(t.distance) > 0)) warnings.push("Enter the approximate distance in km.");
    const vehicleNo = String(t.vehicleNo || "").replace(/[^A-Za-z0-9]/g, "").toUpperCase();
    if (Number(t.mode || 1) === 1 && !vehicleNo && !t.transporterId) warnings.push("Enter a vehicle number or a transporter ID for road transport.");

    const itemList = inv.items.map((it, i) => {
      const hsn = Number(String(it.hsnCode || "").trim()) || 0;
      if (!hsn) warnings.push(`Item ${i + 1} (${it.name}): HSN code is required.`);
      const rate = toNum(it.gstRate);
      return {
        productName: clean(it.name, 100),
        productDesc: clean(it.name, 100),
        hsnCode: hsn,
        quantity: toNum(it.quantity),
        qtyUnit: uqc(it.unit),
        taxableAmount: round2(it.taxable),
        sgstRate: inter ? 0 : rate / 2,
        cgstRate: inter ? 0 : rate / 2,
        igstRate: inter ? rate : 0,
        cessRate: 0,
      };
    });

    const bill = {
      userGstin: seller.gstin,
      supplyType: "O",
      subSupplyType: 1,
      docType: "INV",
      docNo: inv.invoiceNumber,
      docDate: ddmmyyyy(inv.date || inv.createdAt),
      transType: 1,
      fromGstin: seller.gstin,
      fromTrdName: seller.name,
      fromAddr1: seller.addr1,
      fromPlace: seller.city,
      fromPincode: seller.pin,
      fromStateCode: fromState,
      actualFromStateCode: fromState,
      toGstin: GSTIN_RE.test(buyer.gstin) ? buyer.gstin : "URP",
      toTrdName: buyer.name,
      toAddr1: buyer.addr1,
      toPlace: buyer.city,
      toPincode: buyer.pin,
      toStateCode: toState,
      actualToStateCode: toState,
      totalValue: round2(inv.subTotal),
      cgstValue: round2(inv.cgst),
      sgstValue: round2(inv.sgst),
      igstValue: round2(inv.igst),
      cessValue: 0,
      otherValue: round2(inv.additionalCharges),
      totInvValue: round2(inv.totalAmount),
      transporterId: clean(t.transporterId, 15),
      transporterName: clean(t.transporterName, 100),
      transDocNo: clean(t.transDocNo, 15),
      transMode: Number(t.mode) || 1,                 // 1 road · 2 rail · 3 air · 4 ship
      transDistance: Math.round(Number(t.distance) || 0),
      transDocDate: t.transDocDate ? ddmmyyyy(t.transDocDate) : "",
      vehicleNo,
      vehicleType: "R",
      itemList,
    };

    res.status(200).json({
      success: true,
      filename: `eway-${inv.invoiceNumber.replace(/\//g, "-")}.json`,
      json: { version: "1.0.0621", billLists: [bill] },
      warnings,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
