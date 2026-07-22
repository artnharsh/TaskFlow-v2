import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";

const App = () => (
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<div>TaskFlow v2</div>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>

    <Toaster
      position="bottom-right"
      toastOptions={{
        style: {
          background: "#ffffff",
          color: "#16161d",
          border: "1px solid #e9e8f3",
          borderRadius: "999px",
          padding: "0.6rem 1rem",
          boxShadow: "0 8px 24px rgba(28,27,64,0.1)",
          fontSize: "0.875rem",
          fontWeight: 500,
        },
      }}
    />
  </BrowserRouter>
);

export { App };
