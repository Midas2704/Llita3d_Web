"use client";

import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { useCart } from "@/components/carrito/CartContext";

export default function CartIcon({ className = "" }: { className?: string }) {
  const { totalItems } = useCart();

  return (
    <Link
      href="/carrito"
      aria-label="Ver carrito de compras"
      className={`relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-border text-foreground transition-colors hover:border-primary/40 hover:text-primary ${className}`}
    >
      <ShoppingCart size={18} />
      {totalItems > 0 && (
        <span className="absolute -right-1 -top-1 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">
          {totalItems > 99 ? "99+" : totalItems}
        </span>
      )}
    </Link>
  );
}
