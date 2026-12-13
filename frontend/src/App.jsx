import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import Toaster from "./components/Toaster";
import Workspace from "./components/Workspace";
import Login from "./pages/Login";
import Register from "./pages/Register";

const App = () => (
  <>
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<Workspace />} />
        <Route path="/boards/:id" element={<Workspace />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>

    <Toaster />
  </>
);

export default App;
