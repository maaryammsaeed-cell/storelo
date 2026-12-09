// Product bulk import ke liye column definitions, CSV template aur row validation.
// Sirf yahan define ki gayi columns hi import hoti hain — unknown columns ignore.

import { parseCsv, toCsv } from "./csv";

export const DEFAULT_PRODUCT_IMAGE = "/images/products/tshirt.jpg";
export const MAX_IMPORT_ROWS = 5000;

export const PRODUCT_STATUSES = [
  "active",
  "inactive",
  "discontinued",
  "preorder",
  "sale",
];

export const IMPORT_COLUMNS = [
  {
    key: "title",
    header: "title",
    label: "Title",
    required: true,
    example: "Satin Slip Dress",
  },
  {
    key: "category",
    header: "category",
    label: "Category",
    required: false,
    example: "Dresses",
  },
  {
    key: "price",
    header: "price",
    label: "Price",
    required: true,
    example: "120.00",
  },
  {
    key: "oldPrice",
    header: "oldPrice",
    label: "Old / Compare Price",
    required: false,
    example: "150.00",
  },
  {
    key: "stock",
    header: "stock",
    label: "Stock",
    required: false,
    example: "25",
  },
  {
    key: "status",
    header: "status",
    label: "Status",
    required: false,
    example: "active",
  },
  {
    key: "image",
    header: "image",
    label: "Image Path / URL",
    required: false,
    example: "/images/products/dress.jpg",
  },
  {
    key: "colors",
    header: "colors",
    label: "Colors",
    required: false,
    example: "Black;Champagne",
  },
  {
    key: "sizes",
    header: "sizes",
    label: "Sizes",
    required: false,
    example: "S;M;L",
  },
  {
    key: "description",
    header: "description",
    label: "Description",
    required: false,
    example: "Soft satin slip dress with adjustable straps.",
  },
  {
    key: "allowBackorder",
    header: "allowBackorder",
    label: "Allow Backorder",
    required: false,
    example: "false",
  },
  {
    key: "showInCollections",
    header: "showInCollections",
    label: "Show In Collections",
    required: false,
    example: "true",
  },
  {
    key: "preorderReleaseDate",
    header: "preorderReleaseDate",
    label: "Preorder Release Date",
    required: false,
    example: "2026-12-25",
  },
];

// Header aliases — Excel mein log alag naam likh dete hain
const HEADER_ALIASES = {
  title: ["title", "name", "product name", "product title"],
  category: ["category", "collection", "type"],
  price: ["price", "sale price", "selling price"],
  oldPrice: ["oldprice", "old price", "compare at price", "mrp", "original price"],
  stock: ["stock", "quantity", "qty", "inventory"],
  status: ["status", "product status", "visibility"],
  image: ["image", "image path", "image url", "photo", "picture"],
  colors: ["colors", "colours", "color", "colour"],
  sizes: ["sizes", "size"],
  description: ["description", "details", "short description"],
  allowBackorder: ["allowbackorder", "allow backorder", "backorder"],
  showInCollections: [
    "showincollections",
    "show in collections",
    "visible",
    "published",
  ],
  preorderReleaseDate: [
    "preorderreleasedate",
    "preorder release date",
    "release date",
  ],
};

const HEADER_LOOKUP = (() => {
  const lookup = {};
  for (const [key, aliases] of Object.entries(HEADER_ALIASES)) {
    for (const alias of aliases) {
      lookup[normalizeHeader(alias)] = key;
    }
  }
  return lookup;
})();

const STATUS_ALIASES = {
  active: "active",
  publish: "active",
  published: "active",
  live: "active",
  "in stock": "active",
  inactive: "inactive",
  draft: "inactive",
  hidden: "inactive",
  unpublished: "inactive",
  disabled: "inactive",
  "out of stock": "inactive",
  discontinued: "discontinued",
  archived: "discontinued",
  preorder: "preorder",
  "pre-order": "preorder",
  "pre order": "preorder",
  sale: "sale",
  discounted: "sale",
};

function normalizeHeader(value) {
  return String(value ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

function isBlankRow(cells) {
  return !cells || cells.every((cell) => String(cell).trim() === "");
}

function toNumber(value) {
  const cleaned = String(value ?? "")
    .trim()
    .replace(/,/g, "")
    .replace(/[^0-9.-]/g, "");
  if (cleaned === "" || cleaned === "-" || cleaned === ".") return NaN;
  return Number(cleaned);
}

function parseBoolean(value, fallback) {
  const raw = String(value ?? "").trim().toLowerCase();
  if (!raw) return { value: fallback, warning: "" };
  if (["true", "1", "yes", "y", "on"].includes(raw)) return { value: true, warning: "" };
  if (["false", "0", "no", "n", "off"].includes(raw)) return { value: false, warning: "" };
  return {
    value: fallback,
    warning: `"${value}" is not a valid true/false value; the default was used.`,
  };
}

function parseList(value) {
  return [
    ...new Set(
      String(value ?? "")
        .split(/[;|]/)
        .map((item) => item.trim())
        .filter(Boolean)
    ),
  ].slice(0, 30);
}

/**
 * Image cell ko normalize karta hai taake exported aur hand-written files
 * dobara import ho sakein.
 *   - full URL / rooted path → as is
 *   - Windows local path (C:\...) → clear error (public folder ka path chahiye)
 *   - relative path (images/products/x.jpg) → /images/products/x.jpg
 *   - bare file name (x.jpg) → /images/products/x.jpg
 *   - www.example.com/x.jpg → https://www.example.com/x.jpg
 */
function parseImagePath(raw) {
  const value = String(raw ?? "").trim();
  if (!value) return { value: "", error: "" };

  if (/^(https?:\/\/|\/\/|\/|data:image\/)/i.test(value)) {
    return { value, error: "" };
  }

  let candidate = value.replace(/\\/g, "/");

  // Local Windows path: C:/Users/.../photo.jpg
  if (/^[a-zA-Z]:\//.test(candidate)) {
    return {
      value: "",
      error: `Image "${value}" is a local file path. It could not be imported automatically — upload the image from Manage Products, or place the file in the site's public folder and use a path such as "/images/products/photo.jpg".`,
    };
  }

  // public/images/products/x.jpg → /images/products/x.jpg
  candidate = candidate.replace(/^(\.\/)?public\//i, "/");

  if (/^www\./i.test(candidate)) {
    return { value: `https://${candidate}`, error: "" };
  }

  // Relative path: images/products/photo.jpg
  if (candidate.includes("/")) {
    return { value: `/${candidate.replace(/^\.?\//, "")}`, error: "" };
  }

  // Bare file name: photo.jpg → /images/products/photo.jpg
  if (/\.(jpe?g|png|webp|gif|avif|svg|jfif)$/i.test(candidate)) {
    return { value: `/images/products/${candidate}`, error: "" };
  }

  return {
    value: "",
    error: `Image "${value}" is not a valid path or URL. Use a path such as "/images/products/photo.jpg" or a full URL starting with "http://" or "https://".`,
  };
}

export function buildColumnMap(headerCells) {
  const map = {};
  const unknown = [];

  headerCells.forEach((raw, index) => {
    const normalized = normalizeHeader(raw);
    if (!normalized) return;

    const key = HEADER_LOOKUP[normalized];
    if (key) {
      if (map[key] === undefined) map[key] = index;
    } else {
      unknown.push(String(raw).trim());
    }
  });

  return { map, unknown };
}

function validateRow(cells, map, rowNumber) {
  const value = (key) => {
    const index = map[key];
    if (index === undefined) return "";
    return String(cells[index] ?? "").trim();
  };
  // Column file mein mojood hai aur khali nahi hai
  const has = (key) => value(key) !== "";

  const errors = [];
  const warnings = [];

  const title = value("title").slice(0, 200);
  if (!title) errors.push("Title is required.");

  const priceRaw = value("price");
  const price = toNumber(priceRaw);
  if (!priceRaw) {
    errors.push("Price is required.");
  } else if (!Number.isFinite(price) || price < 0) {
    errors.push("Price must be a number greater than or equal to 0.");
  }

  let oldPrice = null;
  const oldPriceRaw = value("oldPrice");
  if (oldPriceRaw) {
    const parsed = toNumber(oldPriceRaw);
    if (!Number.isFinite(parsed) || parsed < 0) {
      errors.push("Old price must be a number greater than or equal to 0.");
    } else {
      oldPrice = parsed;
    }
  }

  let stock = 0;
  const stockRaw = value("stock");
  if (stockRaw) {
    const parsed = toNumber(stockRaw);
    if (!Number.isInteger(parsed) || parsed < 0) {
      errors.push("Stock must be a whole number greater than or equal to 0.");
    } else {
      stock = parsed;
    }
  }

  const statusRaw = value("status").toLowerCase();
  const status = statusRaw ? STATUS_ALIASES[statusRaw] : "active";
  if (!status) {
    errors.push(
      `Status "${value("status")}" is not recognized. Allowed values: ${PRODUCT_STATUSES.join(", ")}.`
    );
  }

  const imageRaw = value("image");
  const parsedImage = parseImagePath(imageRaw);
  const image = parsedImage.value || DEFAULT_PRODUCT_IMAGE;
  if (parsedImage.error) errors.push(parsedImage.error);

  const description = value("description").slice(0, 5000);
  if (value("description").length > 5000) {
    warnings.push("Description was truncated to 5,000 characters.");
  }

  const backorder = parseBoolean(value("allowBackorder"), false);
  if (backorder.warning) warnings.push(backorder.warning);

  const showInCollections = parseBoolean(value("showInCollections"), true);
  if (showInCollections.warning) warnings.push(showInCollections.warning);

  let preorderReleaseDate = null;
  const releaseRaw = value("preorderReleaseDate");
  if (status === "preorder") {
    if (!releaseRaw) {
      errors.push("A release date is required for preorder products (YYYY-MM-DD).");
    } else {
      const date = new Date(releaseRaw);
      if (Number.isNaN(date.getTime())) {
        errors.push("Release date is not a valid date (use YYYY-MM-DD).");
      } else {
        preorderReleaseDate = date;
      }
    }
  }

  const category = value("category").slice(0, 120) || "General";
  const colors = parseList(value("colors"));
  const sizes = parseList(value("sizes"));

  // Naya product banate waqt poore fields chahiye (schema defaults ke sath).
  // Existing product update karte waqt sirf wohi fields bhejni hain jo CSV mein
  // bhare hue hain — khali column ka matlab "purani value ko chhero".
  const provided = {
    title,
    price,
    ...(has("oldPrice") ? { oldPrice } : {}),
    ...(has("stock") ? { stock } : {}),
    ...(has("status") ? { status } : {}),
    ...(has("image") && parsedImage.value ? { image: parsedImage.value } : {}),
    ...(has("description") ? { description } : {}),
    ...(has("category") ? { category } : {}),
    ...(has("colors") ? { colors } : {}),
    ...(has("sizes") ? { sizes } : {}),
    ...(has("allowBackorder") ? { allowBackorder: backorder.value } : {}),
    ...(has("showInCollections")
      ? { showInCollections: showInCollections.value }
      : {}),
    ...(preorderReleaseDate ? { preorderReleaseDate } : {}),
  };

  const product =
    errors.length === 0
      ? {
          title,
          description,
          price,
          oldPrice,
          image,
          category,
          colors,
          sizes,
          stock,
          status,
          allowBackorder: backorder.value,
          preorderReleaseDate,
          showInCollections: showInCollections.value,
        }
      : null;

  // Preview mein sirf file ki asli values dikhao; khali cells ko default se
  // nahi bharna, warna lagta hai ke woh value save hogi.
  const fields = {
    category: has("category") ? category : "",
    price: Number.isFinite(price) ? price : null,
    stock: has("stock") && Number.isInteger(stock) ? stock : null,
    status: has("status") ? status || "" : "",
    image: parsedImage.value || imageRaw,
  };

  return {
    rowNumber,
    title,
    product,
    update: product ? provided : null,
    fields,
    errors,
    warnings,
  };
}

/**
 * CSV text ko validate karke rows return karta hai.
 * Fatal error ho to { fatal } milta hai, warna { rows, unknownHeaders, summary }.
 */
export function parseProductImport(text) {
  const table = parseCsv(text);

  const headerIndex = table.findIndex((cells) => !isBlankRow(cells));
  if (headerIndex === -1) {
    return { fatal: "The file is empty. Download the template and fill it in first." };
  }

  const { map, unknown } = buildColumnMap(table[headerIndex]);

  if (map.title === undefined) {
    return {
      fatal: 'The CSV file is missing the "title" column. Please download the template again.',
    };
  }
  if (map.price === undefined) {
    return {
      fatal: 'The CSV file is missing the "price" column. Please download the template again.',
    };
  }

  const rows = [];
  for (let index = headerIndex + 1; index < table.length; index += 1) {
    const cells = table[index];
    if (isBlankRow(cells)) continue;

    rows.push(validateRow(cells, map, index + 1));

    if (rows.length >= MAX_IMPORT_ROWS) break;
  }

  if (rows.length === 0) {
    return { fatal: "No product rows were found in the file." };
  }

  return {
    rows,
    unknownHeaders: unknown,
    truncatedAtLimit: table.length - headerIndex - 1 > MAX_IMPORT_ROWS,
  };
}

export function buildTemplateCsv() {
  const headers = IMPORT_COLUMNS.map((column) => column.header);

  const rows = [
    headers,
    [
      "Satin Slip Dress",
      "Dresses",
      "120.00",
      "150.00",
      "25",
      "active",
      "/images/products/dress.jpg",
      "Black;Champagne",
      "S;M;L",
      "Soft satin slip dress with adjustable straps.",
      "false",
      "true",
      "",
    ],
    [
      "Classic Denim Jacket",
      "Outerwear",
      "95.50",
      "",
      "10",
      "sale",
      "/images/products/denim-jacket.jpg",
      "Blue",
      "M;L",
      "Timeless denim jacket with a relaxed fit.",
      "false",
      "true",
      "",
    ],
  ];

  // Excel ko UTF-8 samajh aaye is liye BOM
  return "\uFEFF" + toCsv(rows);
}

function formatDateForCsv(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

const EXPORT_VALUE_BUILDERS = {
  title: (product) => product.title || "",
  category: (product) => product.category || "",
  price: (product) => (product.price ?? ""),
  oldPrice: (product) => (product.oldPrice ?? ""),
  stock: (product) => (product.stock ?? ""),
  status: (product) => product.status || "active",
  image: (product) => product.image || "",
  colors: (product) =>
    Array.isArray(product.colors) ? product.colors.join(";") : "",
  sizes: (product) =>
    Array.isArray(product.sizes) ? product.sizes.join(";") : "",
  description: (product) => product.description || "",
  allowBackorder: (product) => (product.allowBackorder ? "true" : "false"),
  showInCollections: (product) =>
    product.showInCollections === false ? "false" : "true",
  preorderReleaseDate: (product) =>
    formatDateForCsv(product.preorderReleaseDate),
};

/**
 * Products ko bulk import template ke exactly same columns/order mein CSV banata hai.
 * Isi liye exported file edit kar ke dobara import ki ja sakti hai.
 */
export function buildExportCsv(products) {
  const header = IMPORT_COLUMNS.map((column) => column.header);

  const rows = (products || []).map((product) =>
    IMPORT_COLUMNS.map((column) => {
      const buildValue = EXPORT_VALUE_BUILDERS[column.key];
      return buildValue ? buildValue(product) : "";
    })
  );

  return "\uFEFF" + toCsv([header, ...rows]);
}
