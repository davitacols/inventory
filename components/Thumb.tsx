"use client";

import { productImage, GENERIC_IMAGE, type Product } from "@/lib/store";

export default function Thumb({
  product,
  className = "thumb",
}: {
  product: Product;
  className?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={className}
      src={productImage(product)}
      alt={product.name}
      loading="lazy"
      onError={(e) => {
        const t = e.currentTarget;
        t.onerror = null;
        t.src = GENERIC_IMAGE;
      }}
    />
  );
}
