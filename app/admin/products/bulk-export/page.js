import Link from "next/link";
import { IMPORT_COLUMNS, PRODUCT_STATUSES } from "@/lib/productImport";

export default function ProductBulkExportPage() {
  return (
    <section className="min-w-0 flex-1">
      {/* Header */}
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-pink-600">
            Products
          </p>
          <h1 className="font-playfair text-3xl text-[#831843] sm:text-4xl">
            Bulk Export Products
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#9d6b82]">
            Download your complete product catalog as a CSV file. The export uses
            exactly the same columns as the bulk import template, so you can edit
            it in Excel or Google Sheets and upload it again.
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
            href="/admin/products/bulk-import"
            className="rounded-xl bg-pink-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-pink-700"
          >
            Go to Bulk Import
          </Link>
        </div>
      </header>

      {/* Export card */}
      <div className="mb-6 rounded-2xl border border-pink-100 bg-white p-6 shadow-sm">
        <h2 className="font-playfair text-xl text-[#831843]">
          Export your product catalog
        </h2>
        <p className="mt-2 max-w-3xl text-sm text-[#5b2b3d]">
          The exported file contains every product in your store, including
          active, inactive, discontinued, preorder, and sale items. Soft-deleted
          products are excluded. Each row uses the same columns and value formats
          as the bulk import template.
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <a
            href="/api/admin/products/bulk-export"
            download
            className="rounded-xl bg-pink-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-pink-700"
          >
            Export Products
          </a>
          <a
            href="/api/admin/products/bulk-import"
            download
            className="rounded-xl border border-pink-200 bg-white px-5 py-2.5 text-sm font-semibold text-[#831843] shadow-sm transition hover:bg-pink-50"
          >
            Download Blank Template
          </a>
        </div>
      </div>

      {/* Steps */}
      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-pink-100 bg-white p-5 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-pink-500">
            STEP 1
          </p>
          <p className="mt-1 font-playfair text-lg text-[#831843]">
            Export your catalog
          </p>
          <p className="mt-1 text-xs text-[#9d6b82]">
            Click Export Products to download all current products as a CSV file.
          </p>
        </div>
        <div className="rounded-2xl border border-pink-100 bg-white p-5 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-pink-500">
            STEP 2
          </p>
          <p className="mt-1 font-playfair text-lg text-[#831843]">
            Edit the file
          </p>
          <p className="mt-1 text-xs text-[#9d6b82]">
            Open the CSV file in Excel or Google Sheets and update the rows you
            need.
          </p>
        </div>
        <div className="rounded-2xl border border-pink-100 bg-white p-5 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-pink-500">
            STEP 3
          </p>
          <p className="mt-1 font-playfair text-lg text-[#831843]">
            Re-import changes
          </p>
          <p className="mt-1 text-xs text-[#9d6b82]">
            Go to Bulk Import, upload the edited file, select Update the existing
            product, validate, and import.
          </p>
        </div>
      </div>

      {/* Round-trip instructions */}
      <div className="mb-6 rounded-2xl border border-pink-100 bg-white p-5 shadow-sm">
        <h2 className="font-playfair text-xl text-[#831843]">
          How the round trip works
        </h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-[#5b2b3d]">
          <li>
            Click <strong>Export Products</strong> to download the catalog. The
            file name includes the current date.
          </li>
          <li>
            Edit any product fields in Excel or Google Sheets. Keep the
            <strong> title</strong> column unchanged for products you want to
            update.
          </li>
          <li>
            Save the file as <strong>CSV (UTF-8)</strong>.
          </li>
          <li>
            Open <strong>Bulk Import</strong>, upload the file, and select{" "}
            <strong>Update the existing product</strong> under &quot;When a
            product title already exists&quot;.
          </li>
          <li>
            Validate the file, review the preview, and click Import. Existing
            products are updated by title; new titles are created as new products.
          </li>
        </ol>

        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <strong>Note:</strong> Products are matched by title. If you change a
          product title in the exported file, that row will create a new product
          instead of updating the existing one.
        </div>
      </div>

      {/* Columns */}
      <div className="rounded-2xl border border-pink-100 bg-white p-5 shadow-sm">
        <h2 className="font-playfair text-xl text-[#831843]">
          Exported columns
        </h2>
        <p className="mt-1 text-sm text-[#9d6b82]">
          These columns match the bulk import template exactly. Allowed status
          values: <code className="text-xs">{PRODUCT_STATUSES.join(", ")}</code>.
        </p>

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
      </div>
    </section>
  );
}
