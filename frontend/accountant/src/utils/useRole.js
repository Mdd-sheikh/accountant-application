import { useContext } from "react";
import { Context } from "../context/Context";

/**
 * What the logged-in person may do. The server enforces these rules;
 * the app only uses them to hide buttons that would be refused.
 */
const useRole = () => {
  const { userinformation } = useContext(Context);
  const role = userinformation?.role || "owner";
  return {
    role,
    canWrite: role !== "viewer",
    canDelete: role === "owner" || role === "admin",
    isManager: role === "owner" || role === "admin",
    isOwner: role === "owner",
  };
};

export default useRole;
