export const MAX_STAGING_IMAGE_BYTES = 750 * 1024;
export function stagingImageType(b:Uint8Array) {
  if(b.length<12) return null;
  const has=(offset:number,...v:number[])=>v.every((n,i)=>b[offset+i]===n);
  if(has(0,255,216,255)) return {mime:"image/jpeg",ext:"jpg"} as const;
  if(has(0,137,80,78,71,13,10,26,10)) return {mime:"image/png",ext:"png"} as const;
  if(has(0,82,73,70,70) && has(8,87,69,66,80)) return {mime:"image/webp",ext:"webp"} as const;
  return null;
}
