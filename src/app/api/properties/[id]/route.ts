import { NextResponse } from "next/server";
import { updateProperty } from "@/lib/property-service";
import type { PropertyUpdate } from "@/lib/property-repository";

const ALLOWED_FIELDS: ReadonlySet<keyof PropertyUpdate> = new Set([
  "title",
  "description",
  "city",
  "price",
  "bedrooms",
  "status",
  "image_url",
]);

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Request body must be a JSON object" },
        { status: 400 }
      );
    }

    const obj = body as Record<string, unknown>;

    const unknownFields = Object.keys(obj).filter(
      (k) => !ALLOWED_FIELDS.has(k as keyof PropertyUpdate)
    );
    if (unknownFields.length > 0) {
      return NextResponse.json(
        { error: `Unknown fields: ${unknownFields.join(", ")}` },
        { status: 400 }
      );
    }

    const updates: Partial<PropertyUpdate> = {};

    if ("title" in obj) {
      if (typeof obj.title !== "string" || obj.title.trim() === "") {
        return NextResponse.json(
          { error: "title must be a non-empty string" },
          { status: 400 }
        );
      }
      updates.title = obj.title.trim();
    }

    if ("city" in obj) {
      if (typeof obj.city !== "string" || obj.city.trim() === "") {
        return NextResponse.json(
          { error: "city must be a non-empty string" },
          { status: 400 }
        );
      }
      updates.city = obj.city.trim();
    }

    if ("description" in obj) {
      if (obj.description !== null && typeof obj.description !== "string") {
        return NextResponse.json(
          { error: "description must be a string or null" },
          { status: 400 }
        );
      }
      updates.description = obj.description;
    }

    if ("price" in obj) {
      if (
        typeof obj.price !== "number" ||
        !isFinite(obj.price) ||
        obj.price <= 0
      ) {
        return NextResponse.json(
          { error: "price must be a positive number" },
          { status: 400 }
        );
      }
      updates.price = obj.price;
    }

    if ("bedrooms" in obj) {
      const bedroomsValue = obj.bedrooms as number;
      if (!Number.isInteger(bedroomsValue) || bedroomsValue < 0) {
        return NextResponse.json(
          { error: "bedrooms must be a non-negative integer" },
          { status: 400 }
        );
      }
      updates.bedrooms = bedroomsValue;
    }

    if ("status" in obj) {
      if (obj.status !== "available" && obj.status !== "sold") {
        return NextResponse.json(
          { error: "status must be 'available' or 'sold'" },
          { status: 400 }
        );
      }
      updates.status = obj.status;
    }

    if ("image_url" in obj) {
      if (obj.image_url !== null && typeof obj.image_url !== "string") {
        return NextResponse.json(
          { error: "image_url must be a string or null" },
          { status: 400 }
        );
      }
      updates.image_url = obj.image_url;
    }

    const updated = await updateProperty(id, updates as PropertyUpdate);

    if (!updated) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    return NextResponse.json(updated);
  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
