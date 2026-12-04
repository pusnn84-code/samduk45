import sharp from "sharp";
import {describe,it,expect,vi} from "vitest";
vi.mock("../../src/features/pastoral/db",()=>({getDb:vi.fn(),rows:vi.fn(),sql:vi.fn()}));
import {normalizePhoto} from "../../src/features/year-word/service";
describe("private photo normalization",()=>{
 it("reencodes raster photos, bounds dimensions and removes metadata",async()=>{
  const input=await sharp({create:{width:2400,height:1200,channels:3,background:"#fefcf1"}}).jpeg().withMetadata().toBuffer();
  const output=await normalizePhoto(input),meta=await sharp(output).metadata();
  expect(meta.format).toBe("webp");expect(meta.width).toBe(1800);expect(meta.exif).toBeUndefined();
 });
 it("rejects SVG, corrupt or oversized inputs",async()=>{
  for(const value of [Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>'),Buffer.from("invalid"),new Uint8Array(3500001)])await expect(normalizePhoto(value)).rejects.toMatchObject({code:"INVALID_PHOTO"});
 });
});
