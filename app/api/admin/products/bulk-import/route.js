import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import {
  buildTemplateCsv,
  MAX_IMPORT_ROWS,
  parseProductImport,
} from "@/lib/productImport";
import {
  bulkUpdateProducts,
  findProductsByTitles,
  insertProducts,
  updateProduct,
} from "@/lib/repo/products";
import { resolveLocalImagesInCsv } from "@/lib/localImageImport";

const MAX_CSV_BYTES = 8 * 1024 * 1024; // 8 MB
const INSERT_BATCH_SIZE = 200;
const PREVIEW_LIMIT = 500;

async function getAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_token")?.value;
  return token ? await verifyToken(token) : null;
}

function describeError(error) {
  if (error?.name === "ValidationError") {
    const details = Object.values(error.errors || {})
      .map((item) => item.message)
      .join(" ");
    return details || "Invalid product data.";
  }
  if (error?.code === 11000) return "Duplicate value in database.";
  return "The database operation failed.";
}

function toPreviewRow(row) {
  // Invalid rows ke liye bhi parsed values dikhao, taake admin ko pata chale
  // file se kya parha gaya (sirf errors dikhana confusing tha).
  // Khali cells default se nahi bharte — jo file mein hai wahi dikhta hai.
  const values = row.fields || {};

  return {
    rowNumber: row.rowNumber,
    title: row.title,
    errors: row.errors,
    warnings: row.warnings,
    duplicate: row.duplicate,
    action: row.action,
    category: values.category || "",
    price: values.price ?? null,
    stock: values.stock ?? null,
    status: values.status || "",
    image: values.image || "",
  };
}

// GET → downloadable CSV template
export async function GET() {
  const admin = await getAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return new NextResponse(buildTemplateCsv(), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="storelo-products-template.csv"',
      "Cache-Control": "no-store",
    },
  });
}

// POST → { csv, dryRun, mode }
//   mode "upsert" → existing titles ko update karo, naye titles create karo
//   mode "skip"   → existing titles ko chhor do
//   dryRun true   → sirf validate karke report do
export async function POST(request) {
  const admin = await getAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const csv = typeof body?.csv === "string" ? body.csv : "";
  if (!csv.trim()) {
    return NextResponse.json(
      { error: "The CSV file is empty. Download the template and fill it in first." },
      { status: 400 }
    );
  }
  if (Buffer.byteLength(csv, "utf8") > MAX_CSV_BYTES) {
    return NextResponse.json(
      { error: "The file is too large. Please upload a file smaller than 8 MB." },
      { status: 413 }
    );
  }

  // Local Windows image paths ko public/uploads mein copy karo, taake wo bhi
  // import ho sakein. Agar file nahi mili to row waisi hi error dikhayegi.
  const prepared = await resolveLocalImagesInCsv(csv);

  const parsed = parseProductImport(prepared.csv);
  if (parsed.fatal) {
    return NextResponse.json({ error: parsed.fatal }, { status: 400 });
  }

  const mode = body?.mode === "skip" ? "skip" : "upsert";
  const rows = parsed.rows;

  // Duplicate titles: database se + isi file ke andar
  const validTitles = rows.filter((row) => row.product).map((row) => row.product.title);
  const existingByTitle = new Map(
    (await findProductsByTitles(validTitles)).map((product) => [
      String(product.title).trim().toLowerCase(),
      product.id,
    ])
  );

  const seenInFile = new Set();
  for (const row of rows) {
    row.duplicate = false;
    row.targetId = null;

    if (!row.product) {
      row.action = "invalid";
      continue;
    }

    row.action = "create";
    const key = row.product.title.trim().toLowerCase();

    // Same title file mein dobara aaye to sirf pehli occurrence process hogi
    if (seenInFile.has(key)) {
      row.duplicate = true;
      row.action = "skip";
      row.warnings.push(
        "This title already appears earlier in the file; only the first occurrence is processed."
      );
      continue;
    }
    seenInFile.add(key);

    const existingId = existingByTitle.get(key);
    if (existingId) {
      row.duplicate = true;
      if (mode === "upsert") {
        row.action = "update";
        row.targetId = existingId;
      } else {
        row.action = "skip";
      }
    }
  }

  const summary = {
    total: rows.length,
    valid: rows.filter((row) => row.product).length,
    invalid: rows.filter((row) => row.errors.length > 0).length,
    duplicates: rows.filter((row) => row.duplicate).length,
    creates: rows.filter((row) => row.action === "create").length,
    updates: rows.filter((row) => row.action === "update").length,
    skipped: rows.filter((row) => row.action === "skip").length,
    inserted: 0,
    updated: 0,
    failed: 0,
  };
  summary.importable = summary.creates + summary.updates;

  if (body?.dryRun) {
    return NextResponse.json({
      dryRun: true,
      mode,
      summary,
      localImagesCopied: prepared.copied,
      localImagesNotFound: prepared.notFound,
      unknownHeaders: parsed.unknownHeaders,
      limit: MAX_IMPORT_ROWS,
      truncatedAtLimit: parsed.truncatedAtLimit,
      truncatedPreview: rows.length > PREVIEW_LIMIT,
      rows: rows.slice(0, PREVIEW_LIMIT).map(toPreviewRow),
    });
  }

  // ---------- Actual import ----------
  const toInsert = rows.filter((row) => row.product && row.action === "create");
  const toUpdate = rows.filter((row) => row.product && row.action === "update");
  const failures = [];

  for (let start = 0; start < toInsert.length; start += INSERT_BATCH_SIZE) {
    const batchRows = toInsert.slice(start, start + INSERT_BATCH_SIZE);
    const batchDocs = batchRows.map((row) => row.product);

    try {
      const created = await insertProducts(batchDocs);
      summary.inserted += Array.isArray(created) ? created.length : batchDocs.length;
    } catch {
      // If a batch fails, retry one by one so a single bad row does not block
      // the rest of the products.
      for (let index = 0; index < batchDocs.length; index += 1) {
        try {
          await insertProducts([batchDocs[index]]);
          summary.inserted += 1;
        } catch (error) {
          failures.push({
            rowNumber: batchRows[index].rowNumber,
            title: batchRows[index].title,
            message: describeError(error),
          });
        }
      }
    }
  }

  for (let start = 0; start < toUpdate.length; start += INSERT_BATCH_SIZE) {
    const batchRows = toUpdate.slice(start, start + INSERT_BATCH_SIZE);
    // Existing product update karte waqt sirf bhare hue columns bhejo.
    // Khali columns purani values ko overwrite nahi karte.
    const operations = batchRows.map((row) => ({
      updateOne: {
        filter: { _id: row.targetId },
        update: { $set: row.update },
      },
    }));

    try {
      const result = await bulkUpdateProducts(operations);
      summary.updated += result?.matchedCount ?? batchRows.length;
    } catch {
      // Fall back to individual updates so one bad row does not block the batch.
      for (const row of batchRows) {
        try {
          const updated = await updateProduct(row.targetId, row.update);
          if (!updated) throw new Error("Product not found.");
          summary.updated += 1;
        } catch (error) {
          failures.push({
            rowNumber: row.rowNumber,
            title: row.title,
            message: describeError(error),
          });
        }
      }
    }
  }

  summary.failed = failures.length;

  return NextResponse.json({
    dryRun: false,
    mode,
    summary,
    localImagesCopied: prepared.copied,
    localImagesNotFound: prepared.notFound,
    unknownHeaders: parsed.unknownHeaders,
    failures,
    rows: rows.slice(0, PREVIEW_LIMIT).map(toPreviewRow),
  });
}
