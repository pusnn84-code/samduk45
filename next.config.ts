import type { NextConfig } from "next";
const config: NextConfig = {
 outputFileTracingIncludes: {
  "/api/notices/pastoral-calendar/2027/pdf": ["./data/pastoral-calendar/2027-source.pdf"],
  "/api/samji/*": ["./data/scripture-library/bible/*.json"],
  "/scripture/bible/**": ["./data/scripture-library/bible/*.json"],
  "/scripture/reading/**": ["./data/scripture-library/bible/*.json"],
  "/api/scripture/hymn-score/**": ["./data/scripture-library/hymns/*.webp"],
  "/api/scripture/supplemental-hymn-score/**": ["./data/scripture-library/supplemental-hymns/*.webp"],
  "/api/scripture/funeral-hymn-score/**": ["./data/scripture-library/funeral-hymns/*.webp"],
 },
};
export default config;

