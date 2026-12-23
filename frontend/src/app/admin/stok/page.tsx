"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function AdminInventoryRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/admin/produk");
  }, [router]);

  return (
    <div className="p-8 text-center text-sm text-slate-600">
      Menu Stok &amp; Inventaris telah disederhanakan dan digabung ke{" "}
      <strong className="text-brand">Katalog &amp; Stok</strong>. Mengalihkan...
    </div>
  );
}
