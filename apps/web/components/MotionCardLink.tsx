"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import type { ReactNode } from "react";

export default function MotionCardLink({
  href,
  className = "",
  children,
}: {
  href: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className={`overflow-hidden rounded-xl border border-neutral-200 shadow-sm transition-shadow hover:shadow-lg dark:border-neutral-800 ${className}`}
    >
      <Link href={href} className="group block">
        {children}
      </Link>
    </motion.div>
  );
}
