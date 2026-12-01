"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useCurrency } from "@/lib/useCurrency";
import { formatPrice } from "@/lib/format";
import { IMPORT_COLUMNS, PRODUCT_STATUSES } from "@/lib/productImport";

const MAX_FILE_BYTES = 8 * 1024 * 1024;

const STEPS = [
  {
    step: "STEP 1",
    title: "Download the CSV template",
    text: "Download the CSV template with all required columns and 2 sample rows.",
  },
  {
    step: "STEP 2",
    title: "Fill in your products",
    text: "Open the file in Excel or Google Sheets and complete one row per product.",
  },
  {
    step: "STEP 3",
    title: "Validate and import",
    text: "Review the validation results, then import your products with one click.",
  },
];

export default function ProductBulkImportPage() {
  const currency = useCurrency();
  const fileInputRef = useRef(null);

  const [fileName, setFileName] = useState("");
  const [csvText, setCsvText] = useState("");
  const [fileError, setFileError] = useState("");
  const [dragging, setDragging] = useState(false);

  const [mode, setMode] = useState("upsert");
  const [validating, setValidating] = useState(false);
  const [importing, setImporting] = useState(false);
  const [preview, setPreview] = useState(null);
  const [importResult, setImportResult] = useState(null);
  const [error, setError] = useState("");

  function resetResults() {
    setPreview(null);
    setImportResult(null);
    setError("");
  }

  async function handleFile(file) {
    setFileError("");
    resetResults();
    setFileName("");
    setCsvText("");

    if (!file) return;

    if (!/\.(csv|txt)$/i.test(file.name)) {
      setFileError(
        "Unsupported file type. Please upload a .csv file (in Excel, use Save As > CSV UTF-8)."
      );
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setFileError(
        "The file exceeds the 8 MB limit. Please split it into smaller files and import them separately."
      );
      return;
    }

    try {
      const text = await file.text();
      if (!text.trim()) {
        setFileError("The selected file is empty. Please choose a file that contains data.");
        return;
      }
      setFileName(file.name);
      setCsvText(text);
    } catch {
      setFileError("The file could not be read. Please try again.");
    }
  }

  function onDrop(event) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer?.files?.[0];
    handleFile(file);
  }

  async function send({ dryRun }) {
    setError("");
    resetResults();

    if (dryRun) setValidating(true);
    else setImporting(true);

    try {
      const res = await fetch("/api/admin/products/bulk-import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csv: csvText, dryRun, mode }),
      });

      const text = await res.text();
      let data = {};
      if (text) {
        try {
          data = JSON.parse(text);
        } catch {
          data = {};
        }
      }

      if (!res.ok) {
        throw new Error(data.error || `Request failed (HTTP ${res.status}).`);
      }

      if (dryRun) setPreview(data);
      else setImportResult(data);
    } catch (err) {
      setError(err.message || "The request failed. Please try again.");
    } finally {
      if (dryRun) setValidating(false);
      else setImporting(false);
    }
  }

  function validateFile() {
    if (!csvText) return;
    send({ dryRun: true });
  }

  function importProducts() {
    if (!preview || preview.summary.importable === 0) return;

    const { creates, updates } = preview.summary;
    const actions = [];
    if (creates > 0) {
      actions.push(`${creates} new product${creates === 1 ? "" : "s"} will be created`);
    }
    if (updates > 0) {
      actions.push(
        `${updates} existing product${updates === 1 ? "" : "s"} will be updated`
      );
    }

    const ok = window.confirm(`${actions.join(" and ")}. Do you want to continue?`);
    if (!ok) return;

    send({ dryRun: false });
  }

  function changeMode(event) {
    setMode(event.target.value);
    // Results depend on the selected mode, so require validation again.
    resetResults();
  }

  function startOver() {
    resetResults();
    setFileName("");
    setCsvText("");
    setFileError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  const summary = preview?.summary || importResult?.summary || null;

  return (
    <section className="min-w-0 flex-1">
      {/* Header */}
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-pink-600">
            Products
          </p>
          <h1 className="font-playfair text-3xl text-[#831843] sm:text-4xl">
            Bulk Import Products
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#9d6b82]">
            Add new products or update existing ones in bulk using a CSV file.
            Download the template, fill in your product data, validate the file,
            and import it.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/admin/products/manage"
            className="rounded-xl border border-pink-200 bg-white px-4 py-2 text-sm font-semibold text-[#831843] shadow-sm transition hover:bg-pink-50"
          >
            Manage Products
          </Link>
          <Link
            href="/admin/products"
            className="rounded-xl border border-pink-200 bg-white px-4 py-2 text-sm font-semibold text-[#831843] shadow-sm transition hover:bg-pink-50"
          >
            View Products
          </Link>
          <Link
            href="/admin/products/bulk-export"
            className="rounded-xl bg-pink-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-pink-700"
          >
            Go to Bulk Export
          </Link>
        </div>
      </header>

      {/* Steps */}
      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        {STEPS.map((item) => (
          <div key={item.step} className="rounded-2xl border border-pink-100 bg-white p-5 shadow-sm">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-pink-500">
              {item.step}
            </p>
            <p className="mt-1 font-playfair text-lg text-[#831843]">{item.title}</p>
            <p className="mt-1 text-xs text-[#9d6b82]">{item.text}</p>
          </div>
        ))}
      </div>

      {/* Instructions + download */}
      <div className="mb-6 rounded-2xl border border-pink-100 bg-white p-5 shadow-sm">
        <h2 className="font-playfair text-xl text-[#831843]">Instructions</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-[#5b2b3d]">
          <li>
            Download the template and open it in Excel or Google Sheets.
          </li>
          <li>
            Enter one product per row. <strong>Title</strong> and{" "}
            <strong>Price</strong> are required fields.
          </li>
          <li>
            In the <strong>Image</strong> column, enter a web path or a URL, for
            example{" "}
            <code className="rounded bg-pink-50 px-1 py-0.5 text-xs">
              /images/products/dress.jpg
            </code>{" "}
            or{" "}
            <code className="rounded bg-pink-50 px-1 py-0.5 text-xs">
              https://example.com/image.jpg
            </code>
            . Local file paths such as{" "}
            <code className="rounded bg-pink-50 px-1 py-0.5 text-xs">
              C:\Users\...
            </code>{" "}
            are not supported. If the column is left blank, a default image will
            be used.
          </li>
          <li>
            The <strong>Status</strong> column accepts only the following values:{" "}
            <code className="text-xs">{PRODUCT_STATUSES.join(", ")}</code>.
          </li>
          <li>
            Separate multiple colors and sizes with a semicolon, for example{" "}
            <code className="text-xs">Black;White</code> and{" "}
            <code className="text-xs">S;M;L</code>.
          </li>
          <li>
            Save the file in <strong>CSV (UTF-8)</strong> format, then upload it
            below.
          </li>
          <li>
            Select whether existing titles should be updated or skipped, validate
            the file, correct any errors, and then click Import.
          </li>
        </ol>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <a
            href="/api/admin/products/bulk-import"
            download
            className="rounded-xl bg-pink-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-pink-700"
          >
            Download CSV Template
          </a>
          <span className="text-xs text-[#9d6b82]">
            The template includes 2 sample rows that you can replace with your own
            data.
          </span>
          <Link
            href="/admin/products/bulk-export"
            className="text-xs font-semibold text-pink-700 underline-offset-2 hover:underline"
          >
            Need to edit existing products? Go to Bulk Export.
          </Link>
        </div>

        <details className="mt-4 rounded-xl border border-pink-100 bg-pink-50/40 p-4">
          <summary className="cursor-pointer text-sm font-semibold text-[#831843]">
            View template columns
          </summary>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-pink-200 text-[#831843]">
                  <th className="px-2 py-1.5 font-semibold">Column</th>
                  <th className="px-2 py-1.5 font-semibold">Required</th>
                  <th className="px-2 py-1.5 font-semibold">Example</th>
                </tr>
              </thead>
              <tbody>
                {IMPORT_COLUMNS.map((column) => (
                  <tr key={column.key} className="border-b border-pink-100/70">
                    <td className="px-2 py-1.5 font-medium text-[#5b2b3d]">
                      {column.header}
                    </td>
                    <td className="px-2 py-1.5 text-[#9d6b82]">
                      {column.required ? "Yes" : "No"}
                    </td>
                    <td className="px-2 py-1.5 text-[#9d6b82]">{column.example}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </div>

      {/* Upload */}
      <div className="mb-6 rounded-2xl border border-pink-100 bg-white p-5 shadow-sm">
        <h2 className="mb-3 font-playfair text-xl text-[#831843]">Upload CSV file</h2>

        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-8 text-center transition ${
            dragging
              ? "border-pink-400 bg-pink-50"
              : "border-pink-200 bg-pink-50/30 hover:border-pink-300"
          }`}
        >
          <p className="text-sm font-semibold text-[#831843]">
            {fileName || "Click to browse, or drag and drop a CSV file here"}
          </p>
          <p className="mt-1 text-xs text-[#9d6b82]">.csv / .txt — max 8 MB</p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.txt,text/csv"
            className="hidden"
            onClick={(event) => event.stopPropagation()}
            onChange={(event) => handleFile(event.target.files?.[0])}
          />
        </div>

        {fileError && (
          <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {fileError}
          </p>
        )}

        <div className="mt-4 rounded-xl border border-pink-100 bg-pink-50/30 p-4">
          <label
            htmlFor="duplicate-mode"
            className="block text-xs font-semibold text-[#7c4a5e]"
          >
            When a product title already exists
          </label>
          <select
            id="duplicate-mode"
            value={mode}
            onChange={changeMode}
            className="mt-2 w-full max-w-md rounded-xl border border-pink-100 bg-white px-3 py-2 text-sm text-[#3f1d2e] outline-none transition focus:border-pink-300 focus:ring-2 focus:ring-pink-100"
          >
            <option value="upsert">Update the existing product</option>
            <option value="skip">Skip and keep the existing product</option>
          </select>
          <p className="mt-1 text-[11px] text-[#9d6b82]">
            Choose &quot;Update the existing product&quot; when re-uploading an
            exported file after editing it.
          </p>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={validateFile}
            disabled={!csvText || validating || importing}
            className="rounded-xl bg-pink-600 px-5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-pink-700 disabled:opacity-50"
          >
            {validating ? "Validating..." : "Validate File"}
          </button>

          {preview && (
            <button
              type="button"
              onClick={importProducts}
              disabled={preview.summary.importable === 0 || importing}
              className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
            >
              {importing
                ? "Importing..."
                : `Import ${preview.summary.importable} Products`}
            </button>
          )}

          {csvText && (
            <button
              type="button"
              onClick={startOver}
              disabled={validating || importing}
              className="rounded-xl border border-pink-200 bg-white px-5 py-2 text-sm font-medium text-[#831843] transition hover:bg-pink-50 disabled:opacity-50"
            >
              Clear
            </button>
          )}
        </div>

        {error && (
          <p className="mt-4 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </p>
        )}
      </div>

      {/* Summary */}
      {summary && (
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
          {importResult ? (
            <>
              <SummaryCard label="Total Rows" value={summary.total} className="text-[#831843]" />
              <SummaryCard label="Created" value={summary.inserted} className="text-emerald-700" />
              <SummaryCard label="Updated" value={summary.updated} className="text-sky-700" />
              <SummaryCard label="Skipped" value={summary.skipped} className="text-amber-700" />
              <SummaryCard label="Failed" value={summary.failed} className="text-rose-700" />
            </>
          ) : (
            <>
              <SummaryCard label="Total Rows" value={summary.total} className="text-[#831843]" />
              <SummaryCard label="Valid Rows" value={summary.valid} className="text-emerald-700" />
              <SummaryCard label="Invalid Rows" value={summary.invalid} className="text-rose-700" />
              <SummaryCard label="Duplicates" value={summary.duplicates} className="text-amber-700" />
              <SummaryCard label="New Products" value={summary.creates} className="text-pink-700" />
              <SummaryCard label="Updates" value={summary.updates} className="text-sky-700" />
              <SummaryCard label="Skipped" value={summary.skipped} className="text-[#9d6b82]" />
            </>
          )}
        </div>
      )}

      {/* Import result */}
      {importResult && (
        <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 shadow-sm">
          <h2 className="font-playfair text-xl text-emerald-800">Import complete</h2>
          <p className="mt-1 text-sm text-emerald-700">
            {importResult.summary.inserted} product
            {importResult.summary.inserted === 1 ? "" : "s"} created,{" "}
            {importResult.summary.updated} updated, {importResult.summary.skipped}{" "}
            skipped, and {importResult.summary.failed} failed.
          </p>

          {importResult.failures?.length > 0 && (
            <div className="mt-3 overflow-x-auto rounded-xl border border-rose-200 bg-white">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-rose-100 text-rose-700">
                    <th className="px-3 py-2 font-semibold">Row</th>
                    <th className="px-3 py-2 font-semibold">Title</th>
                    <th className="px-3 py-2 font-semibold">Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {importResult.failures.map((failure) => (
                    <tr key={`${failure.rowNumber}-${failure.title}`} className="border-b border-rose-50">
                      <td className="px-3 py-2 text-[#5b2b3d]">{failure.rowNumber}</td>
                      <td className="px-3 py-2 text-[#5b2b3d]">{failure.title}</td>
                      <td className="px-3 py-2 text-rose-600">{failure.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/admin/products/manage"
              className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700"
            >
              View / Manage Products
            </Link>
            <button
              type="button"
              onClick={startOver}
              className="rounded-xl border border-emerald-300 bg-white px-4 py-2 text-sm font-medium text-emerald-700 transition hover:bg-emerald-50"
            >
              Import Another File
            </button>
          </div>
        </div>
      )}

      {/* Validation preview */}
      {preview && (
        <div className="rounded-2xl border border-pink-100 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-pink-100 px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-[#831843]">Validation Preview</p>
              <p className="text-xs text-[#9d6b82]">
                Rows marked Create new or Update existing will be processed. Rows
                with errors will be skipped.
              </p>
            </div>
            <p className="text-xs text-[#9d6b82]">Row numbers correspond to your CSV file.</p>
          </div>

          {preview.localImagesCopied > 0 && (
            <p className="border-b border-emerald-100 bg-emerald-50 px-4 py-2 text-xs text-emerald-700">
              {preview.localImagesCopied} local image
              {preview.localImagesCopied === 1 ? "" : "s"} copied into the site&apos;s{" "}
              <code>/uploads</code> folder and will be used for these products.
            </p>
          )}
          {preview.localImagesNotFound?.length > 0 && (
            <p className="border-b border-amber-100 bg-amber-50 px-4 py-2 text-xs text-amber-700">
              {preview.localImagesNotFound.length} local image path
              {preview.localImagesNotFound.length === 1 ? "" : "s"} could not be
              found on the server. Upload those images from Manage Products or
              correct the paths.
            </p>
          )}
          {preview.unknownHeaders?.length > 0 && (
            <p className="border-b border-amber-100 bg-amber-50 px-4 py-2 text-xs text-amber-700">
              Ignored columns: {preview.unknownHeaders.join(", ")}
            </p>
          )}
          {preview.truncatedAtLimit && (
            <p className="border-b border-amber-100 bg-amber-50 px-4 py-2 text-xs text-amber-700">
              Only the first {preview.limit} rows will be imported. Please place the
              remaining rows in a separate file.
            </p>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-pink-50 text-[#831843]">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Row</th>
                  <th className="px-4 py-2.5 font-medium">Title</th>
                  <th className="px-4 py-2.5 font-medium">Category</th>
                  <th className="px-4 py-2.5 font-medium">Price</th>
                  <th className="px-4 py-2.5 font-medium">Stock</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium">Result</th>
                </tr>
              </thead>
              <tbody>
                {preview.rows.map((row) => {
                  const isError = row.errors.length > 0;
                  const isSkipped = row.action === "skip";
                  const isUpdate = row.action === "update";

                  return (
                    <tr
                      key={row.rowNumber}
                      className={`border-b border-pink-100 ${
                        isError ? "bg-rose-50/40" : "odd:bg-pink-50/20"
                      }`}
                    >
                      <td className="px-4 py-2.5 text-xs text-[#9d6b82]">{row.rowNumber}</td>
                      <td className="px-4 py-2.5 font-medium text-[#831843]">
                        {row.title || <span className="text-rose-500">(no title)</span>}
                        {row.warnings.length > 0 && (
                          <p className="text-[11px] font-normal text-amber-600">
                            {row.warnings.join(" ")}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-[#5b2b3d]">{row.category || "—"}</td>
                      <td className="px-4 py-2.5 text-[#5b2b3d]">
                        {row.price === null ? "—" : formatPrice(row.price, currency)}
                      </td>
                      <td className="px-4 py-2.5 text-[#5b2b3d]">
                        {row.stock === null ? "—" : row.stock}
                      </td>
                      <td className="px-4 py-2.5 text-[#5b2b3d]">{row.status || "—"}</td>
                      <td className="px-4 py-2.5 text-xs">
                        {isError ? (
                          <>
                            <span className="text-rose-600">{row.errors.join(" ")}</span>
                            {row.image && (
                              <p className="mt-1 break-all text-[11px] text-[#9d6b82]">
                                Image value: {row.image}
                              </p>
                            )}
                          </>
                        ) : isSkipped ? (
                          <span className="text-amber-600">Duplicate — skipped</span>
                        ) : isUpdate ? (
                          <span className="text-sky-600">Update existing</span>
                        ) : (
                          <span className="text-emerald-600">Create new</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {preview.truncatedPreview && (
            <p className="border-t border-pink-100 px-4 py-2 text-xs text-[#9d6b82]">
              The preview shows the first {preview.rows.length} rows only. The import
              will process all valid rows in the file.
            </p>
          )}
        </div>
      )}
    </section>
  );
}

function SummaryCard({ label, value, className }) {
  return (
    <div className="rounded-2xl border border-pink-100 bg-white p-4 shadow-sm">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9d6b82]">
        {label}
      </p>
      <p className={`mt-1 font-playfair text-2xl font-bold ${className}`}>{value}</p>
    </div>
  );
}