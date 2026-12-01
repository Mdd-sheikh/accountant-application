// Date maths for recurring invoices.

/** The run after `from` for a given frequency (month-end safe: 31 Jan + 1 month = 28/29 Feb). */
export const nextRunAfter = (from, frequency) => {
  const d = new Date(from);
  const day = d.getDate();

  switch (frequency) {
    case "weekly":
      d.setDate(d.getDate() + 7);
      return d;
    case "quarterly":
      return addMonthsClamped(d, 3, day);
    case "yearly":
      return addMonthsClamped(d, 12, day);
    default:
      return addMonthsClamped(d, 1, day);
  }
};

function addMonthsClamped(date, months, originalDay) {
  const d = new Date(date);
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(originalDay, lastDay));
  return d;
}
