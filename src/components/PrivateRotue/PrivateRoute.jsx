import { Navigate, Outlet } from "react-router-dom";
import useAuthUser from "react-auth-kit/hooks/useAuthUser";
import ChatAssistant from "../ChatAssistant/ChatAssistant.jsx";

const PrivateRoute = () => {
  const auth = useAuthUser();


  // If user is not authenticated, redirect to login
  if (!auth?.token) {
    return <Navigate to="/login" replace />;
  }

  // If user is authenticated but not verified, redirect to verification page
  if (auth?.token && auth?.verification !== true) {
    return <Navigate to="/verifyLogIn" replace />;
  }

  // Render child routes if authentication checks pass, plus the help assistant
  // (only ever shown to logged-in, verified users)
  return (
    <>
      <Outlet />
      <ChatAssistant />
    </>
  );
};

export default PrivateRoute;
