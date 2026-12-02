import { useContext } from "react";
import { Context } from "../context/Context";

export const FEATURE_LABELS = {
  ask: "Ask your books",
  digest: "The daily summary",
  accountant: "Accountant access",
  bank: "Bank statement import",
  gst: "GST filing",
  scan: "Scan a bill",
  reminders: "Automatic payment reminders",
  insights: "Insights",
  team: "Team access",
  activity: "The activity log",
  design: "Invoice design",
};

// the cheapest plan that includes each tool (the server has the same table)
export const FEATURE_MIN = {
  ask: "premium", digest: "premium", accountant: "premium", bank: "premium", scan: "premium", reminders: "premium",
  gst: "standard", insights: "standard", team: "standard", activity: "standard", design: "standard",
};

const ORDER = ["free", "standard", "premium"];
// Is the tool included in this plan? Uses what the server says, or the plan's own name if the server is older.
export const planIncludes = (planInfo, key) => {
  const said = planInfo?.features?.[key];
  if (typeof said === "boolean") return said;
  if (!planInfo?.plan) return true;
  return ORDER.indexOf(planInfo.plan) >= ORDER.indexOf(FEATURE_MIN[key] || "premium");
};

export const planNameFor = (key) => (FEATURE_MIN[key] === "standard" ? "Standard" : "Premium");

/**
 * Is an advanced tool locked for this account? Tools are only locked once billing is switched on and the
 * plan doesn't include them. `unlock()` opens the upgrade popup.
 */
const useFeature = (key) => {
  const { planInfo, openUpgrade } = useContext(Context);
  const locked = !!planInfo && planInfo.locks !== false && !planIncludes(planInfo, key);
  const need = FEATURE_MIN[key] || "premium";
  const unlock = () => openUpgrade({
    code: "PLAN_FEATURE",
    message: need === "premium"
      ? `${FEATURE_LABELS[key] || "This tool"} is a Premium feature. Upgrade to Premium to unlock it.`
      : `${FEATURE_LABELS[key] || "This tool"} is included in the Standard and Premium plans. Upgrade to unlock it.`,
    upgradeTo: need,
    plan: planInfo?.plan,
    feature: key,
  });
  return { locked, unlock, need, planName: planNameFor(key) };
};

export default useFeature;
