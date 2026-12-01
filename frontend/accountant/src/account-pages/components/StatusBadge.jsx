import React from "react";
import { STATUS_META } from "../../utils/format";

const StatusBadge = ({ status }) => {
  const meta = STATUS_META[status] || { label: status || "—", tone: "grey" };
  return <span className={`ac-badge ac-badge-${meta.tone}`}>{meta.label}</span>;
};

export default StatusBadge;
