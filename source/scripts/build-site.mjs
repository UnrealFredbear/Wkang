#!/usr/bin/env node
/**
 * Inline the Vite production bundle into one self-contained HTML file.
 *
 * Usage (after `vite build`):
 *   node scripts/build-site.mjs                 # rewrites dist/index.html
 *   node scripts/build-site.mjs ../index.html   # also writes a standalone copy
 *
 * The page has no external scripts, styles, images or fonts, so the inlined
 * HTML can be served directly by GitHub Pages from any sub-path, or opened
 * locally by double-clicking it.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = resolve(root, "dist");
const entry = resolve(dist, "index.html");
const extraOutput = process.argv[2];

let html = readFileSync(entry, "utf8");

const localPath = (url) => {
  const clean = url.split(/[?#]/)[0];
  return resolve(dist, clean.replace(/^\.?\//, ""));
};

const inlineScript = (source) =>
  source.replace(/<\/script/gi, "<\\/script");
const inlineStyle = (source) =>
  source.replace(/<\/style/gi, "<\\/style");

// Preloads are unnecessary once everything lives in this document.
html = html.replace(
  /<link\b[^>]*\brel=["']modulepreload["'][^>]*>\s*/gi,
  "",
);

// Replace every external module script with its inlined source.
html = html.replace(
  /<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>\s*<\/script>/gi,
  (_tag, src) => {
    const file = localPath(src);
    const code = inlineScript(readFileSync(file, "utf8"));
    return `<script type="module">\n${code}\n</script>`;
  },
);

// Replace every compiled stylesheet with an inline <style> block.
html = html.replace(
  /<link\b[^>]*\brel=["']stylesheet["'][^>]*>/gi,
  (tag) => {
    const href = tag.match(/\bhref=["']([^"']+)["']/i)?.[1];
    if (!href) return tag;
    const css = inlineStyle(readFileSync(localPath(href), "utf8"));
    return `<style>\n${css}\n</style>`;
  },
);

if (/\bsrc=["']\/?assets\//i.test(html)) {
  throw new Error("Some external scripts were not inlined.");
}

writeFileSync(entry, html);

const size = `${(Buffer.byteLength(html) / 1024).toFixed(0)} kB`;
console.log(`standalone  -> ${entry} (${size})`);

if (extraOutput) {
  const target = resolve(root, extraOutput);
  writeFileSync(target, html);
  console.log(`standalone  -> ${target} (${size})`);
}
