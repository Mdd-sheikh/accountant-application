import { useCallback, useContext, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Context } from "../../context/Context";
import { apiError, authHeaders } from "../../utils/format";

const loadRazorpay = () =>
  new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve(window.Razorpay);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => (window.Razorpay ? resolve(window.Razorpay) : reject(new Error("Razorpay did not load")));
    s.onerror = () => reject(new Error("Could not reach Razorpay. Check your internet connection."));
    document.body.appendChild(s);
  });

/**
 * Starts a Razorpay checkout for a plan.
 *  1. the server creates the order (the price is decided there)
 *  2. Razorpay Checkout opens
 *  3. after payment the server verifies the signature and switches the plan on
 */
const useCheckout = ({ onPaid } = {}) => {
  const { API_URL, loadAllData, currency } = useContext(Context);
  const [busy, setBusy] = useState("");          // "standard:monthly" while working

  const start = useCallback(async (plan, cycle, coupon) => {
    const key = `${plan}:${cycle}`;
    setBusy(key);
    try {
      const { data: order } = await axios.post(`${API_URL}/billing/order`, { plan, cycle, currency, coupon: coupon || undefined }, authHeaders());
      const Razorpay = await loadRazorpay();

      await new Promise((resolve) => {
        const rzp = new Razorpay({
          key: order.keyId,
          amount: order.amount,
          currency: order.currency,
          order_id: order.orderId,
          name: "Bookwisely",
          description: order.description,
          prefill: order.prefill,
          theme: { color: "#485EB0" },
          modal: { ondismiss: resolve },
          handler: async (resp) => {
            try {
              const { data } = await axios.post(`${API_URL}/billing/verify`, resp, authHeaders());
              toast.success(data.message || "Plan upgraded");
              const n = data.notice || {};
              const sent = [n.email === "sent" && `email${n.emailTo ? ` (${n.emailTo})` : ""}`, n.whatsapp === "sent" && `WhatsApp${n.whatsappTo ? ` (${n.whatsappTo})` : ""}`].filter(Boolean);
              if (sent.length) toast.info(`Payment receipt sent by ${sent.join(" and ")}.`, { autoClose: 8000 });
              await loadAllData();
              onPaid?.(data);
            } catch (err) {
              toast.error(apiError(err, "We could not confirm the payment. If money was deducted, it will be applied shortly — or contact support with your payment ID."), { autoClose: 12000 });
            } finally {
              resolve();
            }
          },
        });
        rzp.on("payment.failed", (r) => toast.error(r?.error?.description || "The payment failed. You have not been charged."));
        rzp.open();
      });
    } catch (err) {
      // show the server's own reason (e.g. "payment keys rejected") rather than a generic line
      toast.error(err.response?.data?.message || apiError(err, err.message), { autoClose: 14000 });
    } finally {
      setBusy("");
    }
  }, [API_URL, loadAllData, onPaid, currency]);

  return { start, busy };
};

export default useCheckout;
