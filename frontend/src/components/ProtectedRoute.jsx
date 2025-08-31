import { Navigate, useLocation } from "react-router-dom";

export default function ProtectedRoute({ children }) {
  const token = localStorage.getItem("token"); // check if logged in
  const location = useLocation();

  if (!token) {
    // if no token, redirect to login
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  // if logged in, show the page
  return children;
}


