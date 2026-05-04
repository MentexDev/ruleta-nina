import { Routes, Route, Navigate } from "react-router-dom";
import Landing from "./pages/Landing";
import Wheel from "./pages/Wheel";
import Result from "./pages/Result";
import Admin from "./pages/Admin";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/play" element={<Wheel />} />
      <Route path="/result" element={<Result />} />
      <Route path="/admin" element={<Admin />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
