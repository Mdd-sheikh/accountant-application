import Activity from "../models/activity.js";

// [method, path pattern, human action, how to name the thing from the JSON response]
const RULES = [
  ["POST", /^\/api\/invoice\/create$/, "Created invoice", (b) => b?.invoice?.invoiceNumber],
  ["POST", /^\/api\/invoice\/payment\//, "Recorded a payment", (b) => b?.invoice?.invoiceNumber],
  ["PATCH", /^\/api\/invoice\/cancel\//, "Cancelled invoice", (b) => b?.invoice?.invoiceNumber],
  ["POST", /^\/api\/documents\/create$/, "Created a document", (b) => b?.document?.docNumber],
  ["PUT", /^\/api\/documents\/update\//, "Edited a document", (b) => b?.document?.docNumber],
  ["PATCH", /^\/api\/documents\/status\//, "Changed document status", (b) => b?.document && `${b.document.docNumber} → ${b.document.status}`],
  ["POST", /^\/api\/documents\/convert\//, "Converted a document", (b) => b?.number],
  ["DELETE", /^\/api\/documents\/delete\//, "Deleted a draft"],
  ["POST", /^\/api\/purchases\/create$/, "Recorded a purchase", (b) => b?.purchase?.purchaseNumber],
  ["POST", /^\/api\/purchases\/payment\//, "Paid a supplier", (b) => b?.purchase?.purchaseNumber],
  ["PATCH", /^\/api\/purchases\/cancel\//, "Cancelled a purchase", (b) => b?.purchase?.purchaseNumber],
  ["POST", /^\/api\/expenses\/create$/, "Added an expense", (b) => b?.expense && `₹${b.expense.totalAmount}`],
  ["PUT", /^\/api\/expenses\/update\//, "Edited an expense"],
  ["DELETE", /^\/api\/expenses\/delete\//, "Deleted an expense"],
  ["POST", /^\/api\/customer\/create$/, "Added a customer", (b) => b?.customer?.name],
  ["PUT", /^\/api\/customer\/update\//, "Edited a customer", (b) => b?.customer?.name],
  ["DELETE", /^\/api\/customer\/delete\//, "Deleted a customer"],
  ["POST", /^\/api\/items\/create/, "Added an item", (b) => b?.item?.name],
  ["PUT", /^\/api\/items\/update/, "Edited an item", (b) => b?.item?.name],
  ["DELETE", /^\/api\/items\/delete/, "Deleted an item"],
  ["POST", /^\/api\/company\/create$/, "Created the company profile"],
  ["PUT", /^\/api\/company\/update$/, "Updated the company profile"],
  ["POST", /^\/api\/customer\/signature$/, "Added a signature"],
  ["DELETE", /^\/api\/customer\/signature\/delete\//, "Deleted a signature"],
  ["POST", /^\/api\/team\/add$/, "Added a team member", (b) => b?.member?.email],
  ["PUT", /^\/api\/team\/update\//, "Changed a team member", (b) => b?.member?.email],
  ["DELETE", /^\/api\/team\/remove\//, "Removed a team member"],
  ["POST", /^\/api\/recurring\/run\//, "Ran a recurring invoice", (b) => b?.invoiceNumber],
  ["PATCH", /^\/api\/recurring\/toggle\//, "Paused / resumed a recurring invoice"],
  ["DELETE", /^\/api\/recurring\/delete\//, "Deleted a recurring schedule"],
  ["POST", /^\/api\/email\/send$/, "Emailed a document"],
  ["PUT", /^\/api\/user\/password$/, "Changed their password"],
  ["POST", /^\/api\/billing\/verify$/, "Upgraded the plan", (b) => b?.planName],
];

/**
 * Records every successful change made through the API. It hooks the response, so
 * controllers need no changes, and it never delays or breaks a request.
 */
const activityLogger = (req, res, next) => {
  const rule = RULES.find(([m, re]) => m === req.method && re.test(req.originalUrl.split("?")[0]));
  if (!rule) return next();

  let body;
  const json = res.json.bind(res);
  res.json = (payload) => { body = payload; return json(payload); };

  res.on("finish", () => {
    if (res.statusCode >= 400 || !req.actor) return;
    const [, , action, name] = rule;
    let detail = "";
    try { detail = (name && name(body)) || ""; } catch { /* ignore */ }
    Activity.create({
      userId: req.user._id,
      actorId: req.actor._id,
      actorName: req.actor.name,
      actorRole: req.role,
      action,
      detail: String(detail || "").slice(0, 120),
      method: req.method,
      path: req.originalUrl.split("?")[0].slice(0, 120),
    }).catch(() => {});
  });
  next();
};

export default activityLogger;
