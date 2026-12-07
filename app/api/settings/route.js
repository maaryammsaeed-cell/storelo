import { NextResponse, connection } from "next/server";
import { cookies } from "next/headers";
import connectDB from "@/lib/mongodb";
import Setting from "@/lib/models/Setting";
import Admin from "@/lib/models/Admin";
import { verifyToken } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { isValidEmail } from "@/lib/email";
import bcrypt from "bcryptjs";
import { passwordProblem } from "@/lib/customerAuth";

// Sirf logged-in admin hi settings dekh/save kar sakta hai
async function getAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_token")?.value;

  if (!token) return null;

  return verifyToken(token);
}

// Text fields ko trim karta hai aur lambai ki hadd me rakhta hai
function cleanField(value, max) {
  return String(value ?? "").trim().slice(0, max);
}

export async function GET() {
  await connection();

  const admin = await getAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await connectDB();

    // Pehli baar page khulne par default settings bana do.
    // upsert use kar rahe hain taake do requests ek saath aayein to duplicate
    // document na bane (pehle yahi bug hua tha).
    const existing = await Setting.findOne({ key: "store" }).lean();
    if (!existing) {
      await Setting.updateOne(
        { key: "store" },
        { $setOnInsert: { key: "store" } },
        { upsert: true }
      );
    }

    // Form me wohi text dikhe jo site par chal raha hai — khali field ki
    // jagah default text (lib/settings.js ka fallback).
    const settings = await getSettings();

    const adminDoc = await Admin.findById(admin.sub).lean();

    return NextResponse.json({
      settings,
      admin: adminDoc
        ? { name: adminDoc.name || "Admin", email: adminDoc.email }
        : { name: "Admin", email: admin.email },
    });
  } catch (error) {
    console.error("Settings load error:", error?.message);
    return NextResponse.json(
      { error: "Unable to load settings." },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  await connection();

  const admin = await getAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
        let credentialsChanged = false;
    const update = {};
    const contentUpdate = {};

    if (body.storeName !== undefined) {
      const storeName = String(body.storeName).trim();
      if (!storeName) {
        return NextResponse.json(
          { error: "Store name cannot be empty." },
          { status: 400 }
        );
      }
      update.storeName = storeName;
    }

    if (body.logo !== undefined) {
      const logo = String(body.logo).trim();
      if (logo && !logo.startsWith("/uploads/") && !logo.startsWith("/images/")) {
        return NextResponse.json(
          { error: "Invalid logo path." },
          { status: 400 }
        );
      }
      update.logo = logo;
    }

    if (body.locale !== undefined) {
      update.locale = String(body.locale).trim() || "en-US";
    }

    // Homepage promotional banners
    if (body.banners !== undefined) {
      if (!Array.isArray(body.banners)) {
        return NextResponse.json(
          { error: "Banners must be a list." },
          { status: 400 }
        );
      }

      const banners = [];

      for (const banner of body.banners) {
        const image = cleanField(banner?.image, 300);
        if (!image) continue; // khali row skip

        if (!image.startsWith("/uploads/") && !image.startsWith("/images/")) {
          return NextResponse.json(
            { error: "Invalid banner image path." },
            { status: 400 }
          );
        }

        const link = cleanField(banner?.link, 200) || "#products";
        const isSafeLink =
          link.startsWith("#") ||
          (link.startsWith("/") && !link.startsWith("//")) ||
          link.startsWith("http://") ||
          link.startsWith("https://");

        if (!isSafeLink) {
          return NextResponse.json(
            { error: "Banner link must be a relative path or http(s) URL." },
            { status: 400 }
          );
        }

        banners.push({
          image,
          title: cleanField(banner?.title, 80),
          subtitle: cleanField(banner?.subtitle, 160),
          link,
          active: banner?.active !== false,
        });
      }

      if (banners.length > 6) {
        return NextResponse.json(
          { error: "You can add up to 6 banners." },
          { status: 400 }
        );
      }

      update.banners = banners;
    }
    // Homepage split sections (image + text)
    if (body.splits !== undefined) {
      if (!Array.isArray(body.splits)) {
        return NextResponse.json(
          { error: "Splits must be a list." },
          { status: 400 }
        );
      }

      const splits = [];

      for (const item of body.splits) {
        const images = (Array.isArray(item?.images) ? item.images : [])
          .map((img) => cleanField(img, 300))
          .filter(Boolean);

        const heading = cleanField(item?.heading, 120);
        if (images.length === 0 && !heading) continue; // khali section skip

        for (const img of images) {
          if (!img.startsWith("/uploads/") && !img.startsWith("/images/")) {
            return NextResponse.json(
              { error: "Invalid split image path." },
              { status: 400 }
            );
          }
        }

        splits.push({
          heading,
          text: cleanField(item?.text, 400),
          buttonLabel: cleanField(item?.buttonLabel, 40) || "Shop Now",
          buttonHref: cleanField(item?.buttonHref, 200) || "#products",
          images,
          active: item?.active !== false,
        });
      }

      if (splits.length > 3) {
        return NextResponse.json(
          { error: "You can add up to 3 split sections." },
          { status: 400 }
        );
      }

      update.splits = splits;
    }


    if (body.supportEmail !== undefined) {
      const supportEmail = String(body.supportEmail).trim().toLowerCase();
      if (!isValidEmail(supportEmail)) {
        return NextResponse.json(
          { error: "Invalid support email address." },
          { status: 400 }
        );
      }
      update.supportEmail = supportEmail;
    }

    if (body.currency !== undefined) {
      update.currency = String(body.currency).trim().toUpperCase().slice(0, 3);
    }

    if (body.lowStockLimit !== undefined) {
      const lowStockLimit = Number(body.lowStockLimit);
      if (
        !Number.isInteger(lowStockLimit) ||
        lowStockLimit < 0 ||
        lowStockLimit > 1000
      ) {
        return NextResponse.json(
          { error: "Low stock limit must be between 0 and 1000." },
          { status: 400 }
        );
      }
      update.lowStockLimit = lowStockLimit;
    }

    if (body.allowBackorder !== undefined) {
      update.allowBackorder = Boolean(body.allowBackorder);
    }

    if (body.orderPrefix !== undefined) {
      const orderPrefix = String(body.orderPrefix).trim().toUpperCase();
      if (!/^[A-Z]{2,5}$/.test(orderPrefix)) {
        return NextResponse.json(
          { error: "Order prefix must be 2 to 5 letters long." },
          { status: 400 }
        );
      }
      update.orderPrefix = orderPrefix;
    }

    if (body.emailNotifications !== undefined) {
      update.emailNotifications = Boolean(body.emailNotifications);
    }

    if (body.orderNotifications !== undefined) {
      update.orderNotifications = Boolean(body.orderNotifications);
    }

    await connectDB();

        // ── Admin email / password change ──
    if (
      body.adminEmail !== undefined ||
      body.adminNewPassword !== undefined ||
      body.adminName !== undefined
    ) {
      const adminAccount = await Admin.findById(admin.sub);
      if (!adminAccount) {
        return NextResponse.json(
          { error: "Admin account not found." },
          { status: 404 }
        );
      }

      const wantsPasswordChange = body.adminNewPassword !== undefined;
      const newEmail = String(body.adminEmail ?? adminAccount.email)
        .trim()
        .toLowerCase();
      const emailChanged = newEmail !== adminAccount.email;

      // Har profile save par current password zaroori (name, email ya password)
      const current = String(body.adminCurrentPassword ?? "");
      if (!current) {
        return NextResponse.json(
          { error: "Current password is required to save profile changes." },
          { status: 400 }
        );
      }

      const correct = await bcrypt.compare(current, adminAccount.passwordHash);
      if (!correct) {
        return NextResponse.json(
          { error: "Current password is incorrect." },
          { status: 401 }
        );
      }

      if (emailChanged) {
        if (!isValidEmail(newEmail)) {
          return NextResponse.json(
            { error: "Invalid email address." },
            { status: 400 }
          );
        }

        const taken = await Admin.findOne({
          email: newEmail,
          _id: { $ne: adminAccount._id },
        }).lean();

        if (taken) {
          return NextResponse.json(
            { error: "This email is already used by another admin." },
            { status: 409 }
          );
        }

        adminAccount.email = newEmail;
        credentialsChanged = true;
      }

      if (wantsPasswordChange) {
        const next = String(body.adminNewPassword ?? "");
        const confirm = String(body.adminConfirmPassword ?? "");

        if (next !== confirm) {
          return NextResponse.json(
            { error: "New password and confirm password do not match." },
            { status: 400 }
          );
        }

        const problem = passwordProblem(next);
        if (problem) {
          return NextResponse.json({ error: problem }, { status: 400 });
        }

        adminAccount.passwordHash = await bcrypt.hash(next, 12);
        credentialsChanged = true;
      }

      if (credentialsChanged) {
        await adminAccount.save();
      }
    }

    let settings = await Setting.findOne({ key: "store" });
    if (!settings) settings = new Setting({ key: "store" });

    Object.assign(settings, update);

    // Hero/footer me purane text ke upar sirf naye fields chadhao
    if (contentUpdate.hero) {
      settings.hero = { ...(settings.hero || {}), ...contentUpdate.hero };
    }
    if (contentUpdate.footer) {
      settings.footer = { ...(settings.footer || {}), ...contentUpdate.footer };
    }

    await settings.save();

    // Admin ka display name update
    if (body.adminName !== undefined) {
      const name = String(body.adminName).trim();
      if (!name) {
        return NextResponse.json(
          { error: "Admin name cannot be empty." },
          { status: 400 }
        );
      }

      const adminDoc = await Admin.findById(admin.sub);
      if (adminDoc) {
        adminDoc.name = name;
        await adminDoc.save();
      }
    }

    const adminDoc = await Admin.findById(admin.sub).lean();

    // Form ko wohi values wapas bhejo jo site par chal rahi hain
    // (khali field ki jagah default text — GET jaisa hi).
    const saved = await getSettings();

        const response = NextResponse.json({
      settings: saved,
      admin: adminDoc
        ? { name: adminDoc.name || "Admin", email: adminDoc.email }
        : null,
    });

    if (credentialsChanged) {
      response.cookies.delete("admin_token");
    }

    return response;
  } catch(error) {
    console.error("Settings update error:", error?.message);
    return NextResponse.json(
      { error: "Unable to save settings." },
      { status: 500 }
    );
  }
}