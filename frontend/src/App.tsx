import { Routes, Route, Navigate } from "react-router-dom";
import TestPage from "./pages/TestPage";
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<TestPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
