#!/usr/bin/env node
"use strict";

/**
 * scripts/bump-version.js — Đồng bộ query string ?v=<version> cho các file JS/CSS
 * trong index.html, admin.html và HV_FX_SCRIPTS của js/state.js (0 npm deps).
 *
 * Cách dùng:
 *   node scripts/bump-version.js --version=9.9.0
 *     -> Tự phát hiện các file .js / .css đang thay đổi trong git working tree
 *   node scripts/bump-version.js --version=9.9.0 --files=js/items.js,pixel-map.css
 *     -> Cộng thêm (hoặc chỉ định với --only) các file cụ thể
 *   node scripts/bump-version.js --version=9.9.0 --all
 *     -> Bump toàn bộ asset local có ?v= trong index.html, admin.html, js/state.js
 *   node scripts/bump-version.js --version=9.9.0 --dry-run
 */

const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const TARGET_FILES = ["index.html", "admin.html", "js/state.js"];

function parseArgs(argv) {
  const opts = { version: "", files: [], only: false, all: false, dryRun: false };
  for (const arg of argv) {
    if (arg.startsWith("--version=")) opts.version = arg.slice("--version=".length).trim();
    else if (arg.startsWith("--files=")) {
      opts.files.push(
        ...arg
          .slice("--files=".length)
          .split(",")
          .map((s) => s.trim().replace(/^\.\//, ""))
          .filter(Boolean)
      );
    } else if (arg === "--only") opts.only = true;
    else if (arg === "--all") opts.all = true;
    else if (arg === "--dry-run") opts.dryRun = true;
  }
  return opts;
}

function getGitModifiedAssets() {
  try {
    const out = execSync("git status --porcelain", { cwd: ROOT, encoding: "utf8" });
    const set = new Set();
    for (const rawLine of out.split(/\r?\n/)) {
      if (!rawLine || rawLine.length < 4) continue;
      let fp = rawLine.slice(3).trim();
      if (fp.includes(" -> ")) fp = fp.split(" -> ").pop().trim();
      fp = fp.replace(/^"|"$/g, "");
      if (/\.(js|css)$/i.test(fp)) set.add(fp);
    }
    return set;
  } catch (_) {
    return new Set();
  }
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.version || !/^[0-9]+(\.[0-9]+){1,3}(-[A-Za-z0-9._-]+)?$/.test(opts.version)) {
    console.error("Usage: node scripts/bump-version.js --version=9.9.0 [--files=a,b] [--only] [--all] [--dry-run]");
    process.exit(1);
  }

  const assetSet = new Set();
  if (!opts.all) {
    if (!opts.only) {
      for (const f of getGitModifiedAssets()) assetSet.add(f);
    }
    for (const f of opts.files) assetSet.add(f);
    if (!assetSet.size) {
      console.log("[bump-version] Không phát hiện file JS/CSS nào thay đổi. Dùng --files=... hoặc --all.");
      return;
    }
  }

  const report = [];
  for (const rel of TARGET_FILES) {
    const abs = path.join(ROOT, rel);
    if (!fs.existsSync(abs)) continue;
    const before = fs.readFileSync(abs, "utf8");
    let after = before;
    let count = 0;

    if (opts.all) {
      after = after.replace(
        /(["'])((?:js\/)?[A-Za-z0-9_./-]+\.(?:js|css))\?v=[^"']+\1/g,
        (full, q, assetPath) => {
          const next = `${q}${assetPath}?v=${opts.version}${q}`;
          if (next !== full) count++;
          return next;
        }
      );
    } else {
      for (const assetPath of assetSet) {
        const re = new RegExp(
          `(["'])(${escapeRegExp(assetPath)})(?:\\?v=[^"']*)?\\1`,
          "g"
        );
        after = after.replace(re, (full, q, matchedPath) => {
          // Tránh chạm vào string mô tả không phải đường dẫn asset trong js/state.js
          if (rel === "js/state.js" && !full.includes("?v=")) return full;
          const next = `${q}${matchedPath}?v=${opts.version}${q}`;
          if (next !== full) count++;
          return next;
        });
      }
    }

    if (after !== before) {
      if (!opts.dryRun) fs.writeFileSync(abs, after, "utf8");
      report.push({ rel, count });
    }
  }

  if (!report.length) {
    console.log(`[bump-version] Không có thẻ ?v= nào cần đổi sang v=${opts.version}.`);
  } else {
    for (const r of report) {
      console.log(`[bump-version] ${opts.dryRun ? "(dry-run) " : ""}${r.rel}: cập nhật ${r.count} tham chiếu -> ?v=${opts.version}`);
    }
  }
}

main();
