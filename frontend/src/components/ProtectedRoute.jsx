import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import Splash from "./Splash";

const ProtectedRoute = () => {
  const status = useSelector((state) => state.auth.status);
  const location = useLocation();

  if (status === "loading") {
    return <Splash label="Checking your session…" />;
  }

  if (status === "anonymous") {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
