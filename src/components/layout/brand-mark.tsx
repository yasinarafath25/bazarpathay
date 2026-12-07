import Image from "next/image";

export function BrandMark({ className }: { className?: string }) {
  return <Image src="/brand/rider-mark.png" alt="" width={256} height={172} unoptimized className={["object-contain", className].filter(Boolean).join(" ")} />;
}
