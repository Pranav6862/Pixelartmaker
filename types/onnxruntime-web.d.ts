/**
 * onnxruntime-web ships ambient module declarations at its root, but its
 * package.json "exports" has no "types" condition, so TypeScript cannot
 * find them. Pull the real declarations in directly.
 */
/// <reference path="../node_modules/onnxruntime-web/types.d.ts" />
