import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import "./index.css";
import { App } from "./App.tsx";
import { Home } from "./pages/Home.tsx";
import { Collection } from "./pages/Collection.tsx";
import { BookDetail } from "./pages/BookDetail.tsx";

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route element={<App />}>
          <Route path="/" element={<Home />} />
          <Route path="/c/:slug" element={<Collection />} />
          <Route path="/c/:slug/b/:bookSlug" element={<BookDetail />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </React.StrictMode>,
);
