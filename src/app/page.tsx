import Image from "next/image";
import { Suspense } from "react";
import { getCachedAvailableProperties } from "@/lib/property-service";
import { PropertyActions } from "./PropertyActions";

// Format a NUMERIC string using Indian number grouping (en-IN) and INR
// currency formatting. Operates on the string directly so the underlying
// PostgreSQL NUMERIC precision is preserved without float conversion.
// Whole-number prices omit unnecessary decimal places.
function formatPrice(price: string): string {
  const [whole = "0", frac = "00"] = price.split(".");

  // Indian grouping: rightmost 3 digits, then groups of 2.
  const groups: string[] = [];
  let w = whole;
  if (w.length > 3) {
    groups.unshift(w.slice(-3));
    w = w.slice(0, -3);
    while (w.length > 2) {
      groups.unshift(w.slice(-2));
      w = w.slice(0, -2);
    }
  }
  if (w) groups.unshift(w);
  const grouped = groups.join(",");

  // Strip trailing zeros from the fraction; omit decimals for whole numbers.
  const fraction = frac.replace(/0+$/, "");
  return fraction ? `₹${grouped}.${fraction}` : `₹${grouped}`;
}

const ALLOWED_IMAGE_PREFIX = "/properties/";
const ALLOWED_IMAGE_SUFFIX = ".webp";
const DEFAULT_IMAGE = "/properties/property-01.webp";

function resolveImageUrl(imageUrl: string | null): string {
  if (!imageUrl || typeof imageUrl !== "string") {
    return DEFAULT_IMAGE;
  }
  if (
    imageUrl.startsWith(ALLOWED_IMAGE_PREFIX) &&
    imageUrl.endsWith(ALLOWED_IMAGE_SUFFIX) &&
    imageUrl.length > ALLOWED_IMAGE_PREFIX.length + ALLOWED_IMAGE_SUFFIX.length
  ) {
    return imageUrl;
  }
  return DEFAULT_IMAGE;
}

async function PropertyList() {
  let properties: Awaited<ReturnType<typeof getCachedAvailableProperties>>;

  try {
    properties = await getCachedAvailableProperties(40);
  } catch {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-3xl">
          Available properties
        </h1>
        <div
          role="alert"
          className="mt-6 rounded-lg border border-red-300 bg-red-50 p-4 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200"
        >
          <h2 className="font-semibold">Unable to load properties</h2>
          <p className="mt-1 text-sm">
            We could not retrieve the property listings right now. Please try again shortly.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-3xl">
          Available properties
        </h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          {properties.length} available {properties.length === 1 ? "property" : "properties"}
        </p>
      </header>

      {properties.length === 0 ? (
        <p className="rounded-lg border border-dashed border-zinc-300 p-8 text-center text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
          No properties are currently available. Please check back later.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {properties.map((property, index) => {
            const imageSrc = resolveImageUrl(property.image_url);
            return (
            <li
              key={property.id}
              className="flex flex-col gap-2 rounded-lg border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="relative h-48 w-full overflow-hidden rounded-t-lg">
                <Image
                  src={imageSrc}
                  alt={property.title}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover"
                  priority={index === 0}
                  loading={index === 0 ? "eager" : "lazy"}
                />
              </div>
              <div className="flex flex-col gap-2 p-5">
                <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                  {property.title}
                </h2>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">{property.city}</p>
                <p className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                  {formatPrice(property.price)}
                </p>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  {property.bedrooms} {property.bedrooms === 1 ? "bedroom" : "bedrooms"}
                </p>
                {property.description ? (
                  <p className="text-sm text-zinc-700 dark:text-zinc-300">{property.description}</p>
                ) : null}
                <PropertyActions
                  id={property.id}
                  price={property.price}
                  status={property.status}
                />
              </div>
            </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      <Suspense fallback={<p className="text-zinc-600 dark:text-zinc-400">Loading properties…</p>}>
        <PropertyList />
      </Suspense>
    </main>
  );
}
