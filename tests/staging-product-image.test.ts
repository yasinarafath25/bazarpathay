import {expect,test} from "vitest";
import {stagingImageType} from "@/lib/staging-product-image";
test("recognizes the supported product image signatures",()=>{
 expect(stagingImageType(Uint8Array.from([255,216,255,225,0,0,0,0,0,0,0,0]))?.mime).toBe("image/jpeg");
 expect(stagingImageType(Uint8Array.from([137,80,78,71,13,10,26,10,0,0,0,0]))?.ext).toBe("png");
 expect(stagingImageType(Uint8Array.from([82,73,70,70,0,0,0,0,87,69,66,80]))?.ext).toBe("webp");
 expect(stagingImageType(new TextEncoder().encode("<svg></svg>!"))).toBeNull();
});
