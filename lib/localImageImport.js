// Bulk import ke liye local (Windows) image paths ko public/uploads mein copy
// karta hai. Ye sirf server par chalta hai — client bundle mein import na karein.
//
// Misal: C:\Users\...\Pictures\jjj.jpg  →  /uploads/bulk-...-jjj.jpg
// Agar extension nahi likhi ho (kkkk) to .jpg/.png waghera try ki jati hain.

import { copyFile, mkdir, stat } from "node:fs/promises";
import path from "node:path";
import { parseCsv, toCsv } from "./csv";
import { buildColumnMap } from "./productImport";

const IMAGE_EXTENSIONS = [
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".gif",
  ".avif",
  ".svg",
  ".jfif",
];

const MAX_LOCAL_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB
const UPLOADS_DIR = path.join(process.cwd(), "public", "uploads");

function isLocalWindowsPath(value) {
  return /^[a-zA-Z]:[\\/]/.test(value) || /^\\\\[^\\]/.test(value);
}

async function findExistingFile(candidate) {
  const paths = [candidate];

  // "kkkk" jaisi value ho aur file kkkk.jpg ho to wo bhi try karo
  if (!path.extname(candidate)) {
    for (const extension of IMAGE_EXTENSIONS) paths.push(candidate + extension);
  }

  for (const filePath of paths) {
    try {
      const stats = await stat(filePath);
      if (stats.isFile() && stats.size > 0 && stats.size <= MAX_LOCAL_IMAGE_BYTES) {
        return filePath;
      }
    } catch {
      // File mojood nahi — agla candidate try karo
    }
  }

  return null;
}

function buildUploadName(sourcePath) {
  const extension = path.extname(sourcePath).toLowerCase() || ".jpg";
  const base = path
    .basename(sourcePath, path.extname(sourcePath))
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return `bulk-${unique}${base ? `-${base}` : ""}${extension}`;
}

/**
 * CSV text mein jo image cells local Windows paths hain unhein public/uploads
 * mein copy karke web paths bana deta hai.
 *
 * @returns {Promise<{ csv: string, copied: number, notFound: string[] }>}
 */
export async function resolveLocalImagesInCsv(csvText) {
  const table = parseCsv(csvText);
  const headerIndex = table.findIndex((cells) =>
    cells.some((cell) => String(cell).trim() !== "")
  );

  if (headerIndex === -1) {
    return { csv: csvText, copied: 0, notFound: [] };
  }

  const { map } = buildColumnMap(table[headerIndex]);
  if (map.image === undefined) {
    return { csv: csvText, copied: 0, notFound: [] };
  }

  let copied = 0;
  const notFound = [];

  for (let index = headerIndex + 1; index < table.length; index += 1) {
    const cells = table[index];
    if (!cells) continue;

    const raw = String(cells[map.image] ?? "").trim();
    if (!raw || !isLocalWindowsPath(raw)) continue;

    const sourcePath = await findExistingFile(raw);
    if (!sourcePath) {
      notFound.push(raw);
      continue;
    }

    try {
      await mkdir(UPLOADS_DIR, { recursive: true });
      const fileName = buildUploadName(sourcePath);
      await copyFile(sourcePath, path.join(UPLOADS_DIR, fileName));

      while (cells.length <= map.image) cells.push("");
      cells[map.image] = `/uploads/${fileName}`;
      copied += 1;
    } catch {
      notFound.push(raw);
    }
  }

  return {
    csv: copied > 0 ? toCsv(table) : csvText,
    copied,
    notFound,
  };
}
