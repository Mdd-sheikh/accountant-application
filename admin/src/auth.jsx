import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import api, { getToken, setToken } from "./api";

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export const AuthProvider = ({ children }) => {
  const [email, setEmail] = useState("");
  const [ready, setReady] = useState(false);          // finished checking a saved session

  const signOut = useCallback(() => { setToken(""); setEmail(""); }, []);

  useEffect(() => {
    if (!getToken()) { setReady(true); return undefined; }
    api.get("/me").then((r) => setEmail(r.data.email)).catch(() => setToken("")).finally(() => setReady(true));
    return undefined;
  }, []);

  useEffect(() => {
    window.addEventListener("bw-admin-signed-out", signOut);
    return () => window.removeEventListener("bw-admin-signed-out", signOut);
  }, [signOut]);

  const signIn = async (mail, password) => {
    const { data } = await api.post("/login", { email: mail, password });
    setToken(data.token);
    setEmail(data.email);
  };

  return <AuthCtx.Provider value={{ email, ready, signIn, signOut }}>{children}</AuthCtx.Provider>;
};
