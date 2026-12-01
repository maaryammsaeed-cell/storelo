"use client";

import Link from "next/link";

export default function EmployeesPage() {
  return (
    <section className="min-w-0 flex-1">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-pink-600">
            Employee Section
          </p>
          <h1 className="font-playfair text-3xl text-[#831843] sm:text-4xl">
            Employees List
          </h1>
          <p className="mt-1 text-sm text-[#9d6b82]">
            Manage store employees and assign roles created in Employee Roles.
          </p>
        </div>

        <Link
          href="/admin/employee-roles"
          className="rounded-xl bg-[#b37b95] px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-pink-700"
        >
          Manage Employee Roles
        </Link>
      </header>

      <div className="rounded-2xl border border-pink-100 bg-white p-12 text-center shadow-sm">
        <p className="text-sm font-medium text-[#831843]">
          No employees added yet
        </p>
        <p className="mt-1 text-xs text-[#9d6b82]">
          Configure roles and permissions in{" "}
          <Link
            href="/admin/employee-roles"
            className="font-semibold text-pink-600 underline-offset-2 hover:underline"
          >
            Employee Roles
          </Link>{" "}
          first.
        </p>
      </div>
    </section>
  );
}
