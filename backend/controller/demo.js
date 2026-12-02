// "Try it with demo data": one tap creates a sample customer, items and an invoice so a new owner can see
// (and send) a real-looking invoice straight away. Everything is flagged isDemo, the demo invoice has its own
// number (DEMO/0001) so it never takes a place in the real GST number series or the plan's invoice count,
// and "Remove demo data" deletes it all again.

import companymodel from "../models/company.js";
import { Customer } from "../models/customer.js";
import { Item } from "../models/item.js";
import invoice from "../models/invoice.js";
import { UserRegister } from "../models/User.js";
import { buildLines, computeTotals, snapshotCompany, snapshotCustomer, newShareToken } from "../utils/documentBuilder.js";

const owner = (req, res) => {
  if (req.actor?.ownerId) { res.status(403).json({ success: false, message: "Only the account owner can use demo data" }); return false; }
  return true;
};

// a few typical items per kind of business: [name, unit, HSN/SAC, GST %, price]
const KINDS = {
  "Shop / retail": [["Packaged food", "PCS", "2106", 12, 50], ["Stationery", "PCS", "4820", 12, 40], ["Electronics accessory", "PCS", "8517", 18, 400]],
  "Services / freelancer": [["Consulting (per hour)", "HRS", "998311", 18, 1500], ["Design work", "NOS", "998391", 18, 5000], ["Monthly retainer", "NOS", "998399", 18, 25000]],
  "Restaurant / cafe": [["Meal", "NOS", "996331", 5, 250], ["Beverage", "NOS", "996331", 5, 80], ["Catering (per plate)", "NOS", "996334", 5, 350]],
  "Wholesale / trading": [["Goods (per unit)", "PCS", "9999", 18, 250], ["Goods (per box)", "BOX", "9999", 12, 1200], ["Transport / freight", "NOS", "996511", 5, 2000]],
  "Repairs / workshop": [["Labour charges", "HRS", "998719", 18, 500], ["Spare part", "PCS", "8708", 28, 800], ["Service visit", "NOS", "998719", 18, 700]],
  "Education / coaching": [["Course fee", "NOS", "999293", 18, 10000], ["Monthly tuition", "NOS", "999293", 18, 2500], ["Study material", "PCS", "4901", 0, 400]],
};
const QTY = [2, 1, 1];

// POST /user/demo   { type }
export const createDemo = async (req, res) => {
  try {
    if (!owner(req, res)) return;
    const userId = req.user._id;

    const existing = await invoice.findOne({ userId, isDemo: true });
    // the demo can only be tried once; after that the person goes on to a real invoice
    if (existing) return res.status(200).json({ success: true, already: true, reason: "exists", invoice: existing });
    if (req.user.demoUsedAt) return res.status(200).json({ success: true, already: true, reason: "used" });

    const kind = KINDS[req.body.type] ? req.body.type : "Shop / retail";

    // use the owner's own company if they have one; otherwise make a sample one
    let company = await companymodel.findOne({ userId });
    let madeCompany = false;
    if (!company) {
      company = await companymodel.create({
        userId, isDemo: true, compnayName: "Demo Traders (sample)", companyAddress: "12 Market Road", companyCity: "Mumbai", companyPincode: "400001",
      });
      madeCompany = true;
    }

    const customer = await Customer.create({
      userId, isDemo: true, name: "Demo Customer (sample)", address: { line1: "45 Station Road", city: "Pune", state: "Maharashtra", pincode: "411001" },
      notes: "Created by the demo. Safe to delete.",
    });

    const items = [];
    for (const [name, unit, hsnCode, gstRate, price] of KINDS[kind]) {
      items.push(await Item.create({ userId, isDemo: true, name: `${name} (sample)`, unit, hsnCode, gstRate, price }));
    }

    const { lines } = buildLines(items.slice(0, 2).map((it, i) => ({ name: it.name, quantity: QTY[i], price: it.price, gstRate: it.gstRate, hsnCode: it.hsnCode, unit: it.unit })));
    const totals = computeTotals(lines, { additionalCharges: 0, companyGst: company.companyGST, placeOfSupply: "" });
    const today = new Date();
    const due = new Date(today.getTime() + 15 * 86400000);

    const demoInvoice = await invoice.create({
      userId, isDemo: true,
      invoiceNumber: "DEMO/0001",
      company: snapshotCompany(company),
      customer: snapshotCustomer(customer),
      items: lines,
      ...totals,
      Remark: "This is a demo invoice, created so you can try sending it.",
      date: today, dueDate: due,
      shareToken: newShareToken(),
    });

    await UserRegister.updateOne({ _id: userId }, { demoUsedAt: new Date() });
    res.status(201).json({ success: true, invoice: demoInvoice, madeCompany, kind });
  } catch (error) {
    console.error("DEMO CREATE ERROR 👉", error.message);
    res.status(500).json({ success: false, message: "Could not create the demo data. Please try again." });
  }
};

// DELETE /user/demo
export const removeDemo = async (req, res) => {
  try {
    if (!owner(req, res)) return;
    const userId = req.user._id;
    const inv = await invoice.deleteMany({ userId, isDemo: true });
    await Customer.deleteMany({ userId, isDemo: true });
    await Item.deleteMany({ userId, isDemo: true });

    // the sample company only goes if no real invoice uses it; otherwise it simply becomes theirs
    const demoCompany = await companymodel.findOne({ userId, isDemo: true });
    if (demoCompany) {
      const used = await invoice.exists({ userId, "company.companyId": demoCompany._id });
      if (used) await companymodel.updateOne({ _id: demoCompany._id }, { isDemo: false });
      else await companymodel.deleteOne({ _id: demoCompany._id });
    }
    res.status(200).json({ success: true, removed: inv.deletedCount, message: "Demo data removed" });
  } catch (error) {
    console.error("DEMO REMOVE ERROR 👉", error.message);
    res.status(500).json({ success: false, message: "Could not remove the demo data" });
  }
};
