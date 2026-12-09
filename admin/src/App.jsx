import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./auth";
import { ToastProvider } from "./components/ui";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Overview from "./pages/Overview";
import Revenue from "./pages/Revenue";
import Usage from "./pages/Usage";
import Users from "./pages/Users";
import Subscriptions from "./pages/Subscriptions";
import Activity from "./pages/Activity";
import Blog from "./pages/Blog";
import BlogEditor from "./pages/BlogEditor";
import Announcement from "./pages/Announcement";
import Winback from "./pages/Winback";
import Plans from "./pages/Plans";
import Coupons from "./pages/Coupons";
import Partners from "./pages/Partners";
import System from "./pages/System";
import Audit from "./pages/Audit";

const Private = ({ children }) => {
  const { email, ready } = useAuth();
  if (!ready) return <div className="login"><div className="skel" style={{ width: 220, height: 20 }} /></div>;
  return email ? children : <Navigate to="/login" replace />;
};

const App = () => (
  <BrowserRouter>
    <ToastProvider>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<Private><Layout /></Private>}>
            <Route index element={<Overview />} />
            <Route path="revenue" element={<Revenue />} />
            <Route path="usage" element={<Usage />} />
            <Route path="users" element={<Users />} />
            <Route path="subscriptions" element={<Subscriptions />} />
            <Route path="activity" element={<Activity />} />
            <Route path="blog" element={<Blog />} />
            <Route path="blog/:id" element={<BlogEditor />} />
            <Route path="announcement" element={<Announcement />} />
            <Route path="winback" element={<Winback />} />
            <Route path="plans" element={<Plans />} />
            <Route path="coupons" element={<Coupons />} />
            <Route path="partners" element={<Partners />} />
            <Route path="system" element={<System />} />
            <Route path="audit" element={<Audit />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </AuthProvider>
    </ToastProvider>
  </BrowserRouter>
);

export default App;
