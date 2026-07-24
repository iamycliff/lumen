"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";

export function UserAvatar({
  name,
  src,
  size = 32,
  className,
  ring = true,
}: {
  name: string;
  src: string;
  size?: number;
  className?: string;
  ring?: boolean;
}) {
  const initial = (name?.trim()?.[0] || "L").toUpperCase();
  const imageSrc = src?.trim() || null;

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#1a2744] text-[0.7em] font-semibold text-white/80",
        ring && "ring-2 ring-white/20 shadow-[0_0_16px_rgba(167,139,250,0.35)]",
        className,
      )}
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {imageSrc ? (
        <Image
          src={imageSrc}
          alt={name}
          width={size}
          height={size}
          className="h-full w-full object-cover"
          priority={size >= 40}
        />
      ) : (
        <span aria-hidden>{initial}</span>
      )}
    </span>
  );
}
