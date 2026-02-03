"use client";

import AdminGuard from "../_components/AdminGuard"; 
import AdminContent from "./AdminContent";

export default function Page() {
  return (
    <AdminGuard>
      <AdminContent />
    </AdminGuard>
  );
}