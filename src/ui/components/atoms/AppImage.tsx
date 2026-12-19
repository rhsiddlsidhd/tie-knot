"use client";

import { cn } from "@/lib/cn";
import type { StaticImageData } from "next/image";
import Image from "next/image";
import { useState } from "react";
import { cloudinaryImageLoader } from "@/lib/cloudinary-image-loader";

const FALLBACK_SRC = "/assets/images/default/placeholder.svg";

type ObjectFit = "cover" | "contain";

const OBJECT_FIT_CLASSES: Record<ObjectFit, string> = {
  cover: "object-cover",
  contain: "object-contain",
};

interface AppImageProps {
  src: string | StaticImageData;
  alt?: string;
  sizes?: string;
  className?: string;
  loading?: "eager" | "lazy";
  zoomOnHover?: boolean;
  objectFit?: ObjectFit;
}

const AppImage = ({
  src,
  alt = "",
  sizes = "(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw",
  className,
  loading,
  zoomOnHover = false,
  objectFit = "cover",
}: AppImageProps) => {
  const [failedSrc, setFailedSrc] = useState<AppImageProps["src"] | null>(null);
  const isImageUnavailable = !src || failedSrc === src;
  const resolvedSrc = isImageUnavailable ? FALLBACK_SRC : src;
  const isCloudinarySrc =
    typeof resolvedSrc === "string" &&
    resolvedSrc.includes("res.cloudinary.com");

  return (
    <Image
      src={resolvedSrc}
      {...(isCloudinarySrc ? { loader: cloudinaryImageLoader } : {})}
      sizes={sizes}
      fill
      alt={isImageUnavailable ? alt || "이미지를 불러올 수 없습니다" : alt}
      className={cn(
        OBJECT_FIT_CLASSES[objectFit],
        zoomOnHover &&
          "transition-transform duration-700 ease-[cubic-bezier(0.25,0.46,0.45,0.94)] group-hover:scale-[1.06]",
        className,
      )}
      {...(loading !== undefined ? { loading } : {})}
      onError={() => setFailedSrc(src)}
    />
  );
};

export { AppImage };
