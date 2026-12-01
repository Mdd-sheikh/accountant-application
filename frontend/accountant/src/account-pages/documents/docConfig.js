// One description per sales document, used by the generic list + editor.

export const DOCS = {
  invoice: {
    label: "Invoice", plural: "Invoices", icon: "fa-file-invoice",
    listPath: "/503/invoice", createPath: "/503/invoice/create",
    dateLabel: "Invoice date", dueLabel: "Due date", numberField: "invoiceNumber",
  },
  quotation: {
    label: "Quotation", plural: "Quotations", icon: "fa-file-lines",
    listPath: "/503/quotation", createPath: "/503/quotation/create",
    dateLabel: "Quotation date", dueLabel: "Valid until", validityDays: 15,
    blurb: "Send a price offer. When the customer accepts, turn it into an invoice in one click.",
    statuses: ["draft", "sent", "accepted", "rejected"],
    convertTo: ["proforma", "invoice"],
    defaultTerms: "This quotation is valid until the date shown. Prices are subject to change after that date.",
  },
  proforma: {
    label: "Proforma Invoice", plural: "Proforma Invoices", icon: "fa-file-contract",
    listPath: "/503/performainvoice", createPath: "/503/performainvoice/create",
    dateLabel: "Date", dueLabel: "Valid until", validityDays: 15,
    blurb: "A preliminary bill for advance payment or customs. Not a tax invoice.",
    statuses: ["draft", "sent"],
    convertTo: ["invoice"],
    defaultTerms: "This is not a tax invoice. A tax invoice will be issued on confirmation of the order.",
  },
  challan: {
    label: "Delivery Challan", plural: "Delivery Challans", icon: "fa-truck-fast",
    listPath: "/503/deliverychallan", createPath: "/503/deliverychallan/create",
    dateLabel: "Challan date", dueLabel: "Delivery date", validityDays: 0,
    blurb: "Record goods sent to a customer. Convert to an invoice once the sale is confirmed.",
    statuses: ["draft", "dispatched", "delivered"],
    convertTo: ["invoice"],
    defaultTerms: "Goods are delivered for the purpose stated and remain the property of the supplier until invoiced.",
  },
  creditnote: {
    label: "Credit Note", plural: "Credit Notes", icon: "fa-file-circle-minus",
    listPath: "/503/creditnote", createPath: "/503/creditnote/create",
    dateLabel: "Date", dueLabel: "",
    blurb: "Reduce what a customer owes — for returns, discounts or billing corrections.",
    statuses: ["issued"],
    convertTo: [],
    needsInvoice: true,
    adjustsByDefault: true,
    defaultTerms: "This credit note is issued against the invoice referenced above.",
  },
  salesreturn: {
    label: "Sales Return", plural: "Sales Returns", icon: "fa-rotate-left",
    listPath: "/503/salesreturn", createPath: "/503/salesreturn/create",
    dateLabel: "Return date", dueLabel: "",
    blurb: "Record goods a customer sent back. Optionally adjust the invoice balance.",
    statuses: ["issued"],
    convertTo: [],
    needsInvoice: true,
    adjustsByDefault: false,
    defaultTerms: "Goods returned are subject to inspection by the supplier.",
  },
};

export const DOC_ORDER = ["invoice", "quotation", "proforma", "challan", "creditnote", "salesreturn"];

export const GST_SLABS = [0, 0.1, 0.25, 1.5, 3, 5, 6, 7.5, 12, 18, 28];
export const PAY_METHODS = ["Cash", "UPI", "Bank Transfer", "Cheque", "Card", "Other"];
