  import { NextResponse, connection } from "next/server";
    import { getCustomerSession } from "@/lib/customerAuth";
    import connectDB from "@/lib/mongodb";
    import Address from "@/lib/models/Address";

    const VALID_PAKISTAN_CITIES = [
      "karachi", "lahore", "faisalabad", "rawalpindi", "gujranwala",
      "peshawar", "multan", "hyderabad", "islamabad", "quetta",
      "bahawalpur", "sargodha", "sialkot", "sukkur", "larkana",
      "sheikhupura", "rahim yar khan", "jhang", "dera ghazi khan",
      "gujrat", "sahiwal", "wah cantonment", "mardan", "kasur",
      "okara", "mingora", "nawabshah", "chiniot", "kotri",
      "kamoke", "hafizabad", "sadiqabad", "mirpur khas", "burewala",
      "kohat", "khanewal", "dadu", "turbat", "muzaffargarh", "abbottabad"
    ];

    const VALID_PROVINCES = [
      "punjab", "sindh", "khyber pakhtunkhwa", "kpk",
      "balochistan", "islamabad", "islamabad capital territory",
      "azad kashmir", "gilgit-baltistan"
    ];

    export async function POST(request) {
      await connection();
      try {
        const { field, value, addressId } = await request.json();
        const text = String(value || "").trim();

        if (!text) {
          return NextResponse.json({ valid: false, error: "This field cannot be empty." });
        }

        // 1. Session & DB Data
        const customer = await getCustomerSession();
        const norm = (v) => String(v ?? "").replace(/\s+/g, " ").trim().toLowerCase();
        const normPhone = (v) => String(v ?? "").replace(/\D/g, "").slice(-10);

        const accountName = customer 
          ? [customer.name?.firstname, customer.name?.lastname].filter(Boolean).join(" ") 
          : "";
        const accountPhone = customer?.phone || "";

        // 2. Field-by-Field Strict Check
        switch (field) {
          case "name": {
            if (!/^[a-zA-Z\s]{3,50}$/.test(text)) {
              return NextResponse.json({ valid: false, error: "Name can only contain alphabets (min 3 chars)." });
            }
            if (customer && accountName && norm(text) !== norm(accountName)) {
              return NextResponse.json({ 
                valid: false, 
                error: `Name must match your account name (${accountName}).` 
              });
            }
            return NextResponse.json({ valid: true, success: "Name verified!" });
          }

          case "email": {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(text)) {
              return NextResponse.json({ valid: false, error: "Invalid email format." });
            }
            if (customer && customer.email && norm(text) !== norm(customer.email)) {
              return NextResponse.json({ 
                valid: false, 
                error: `Email must match your account email (${customer.email}).` 
              });
            }
            return NextResponse.json({ valid: true, success: "Email verified!" });
          }

          case "phone": {
            const clean = text.replace(/[\s-]/g, "");
            const pkPhone = /^((\+92)|(0092)|(92)|0)?3[0-9]{9}$/;
            if (!pkPhone.test(clean)) {
              return NextResponse.json({ valid: false, error: "Enter valid 11-digit mobile number (e.g. 03001234567)." });
            }
            if (customer && accountPhone && normPhone(clean) !== normPhone(accountPhone)) {
              return NextResponse.json({ 
                valid: false, 
                error: `Phone must match your registered number (${accountPhone}).` 
              });
            }
            return NextResponse.json({ valid: true, success: "Phone verified!" });
          }

          case "city": {
            if (!/^[a-zA-Z\s]{3,30}$/.test(text)) {
              return NextResponse.json({ valid: false, error: "City name can only contain letters." });
            }
            const cityLower = text.toLowerCase();
            const isValidCity = VALID_PAKISTAN_CITIES.some(c => cityLower === c || cityLower.includes(c));
            
            if (!isValidCity) {
              return NextResponse.json({ 
                valid: false, 
                error: "City not recognized. Please enter a valid city name." 
              });
            }
            return NextResponse.json({ valid: true, success: "Valid delivery city!" });
          }

          case "state": {
            if (!/^[a-zA-Z\s]{2,30}$/.test(text)) {
              return NextResponse.json({ valid: false, error: "State/Province can only contain letters." });
            }
            const stateLower = text.toLowerCase();
            const isValidProvince = VALID_PROVINCES.some(p => stateLower.includes(p));
            if (!isValidProvince) {
              return NextResponse.json({ valid: false, error: "Please enter a valid province (e.g. Punjab, Sindh, KPK)." });
            }
            return NextResponse.json({ valid: true, success: "State confirmed!" });
          }

          case "address": {
            if (text.length < 8) {
              return NextResponse.json({ valid: false, error: "Address is too short (min 8 characters)." });
            }
            return NextResponse.json({ valid: true, success: "Address looks complete!" });
          }

          default:
            return NextResponse.json({ valid: true });
        }
      } catch (err) {
        return NextResponse.json({ valid: false, error: "Validation server error" }, { status: 500 });
      }
    }