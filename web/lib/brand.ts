// Display names the public repo leaves out, so a search for them does not find it.
// Set them in web/.env.local, which git ignores. Local runs and the recorded takes
// then show them, and a fresh clone shows the neutral defaults below.
//
//   NEXT_PUBLIC_PRODUCT     product name as the video and deck show it (public by default,
//                           drop it from PUBLIC_ENV_KEYS when the name itself is private)
//   NEXT_PUBLIC_PS          problem statement ID
//   NEXT_PUBLIC_EVENT       short event label, such as the hackathon and year
//   NEXT_PUBLIC_TAGLINE     the title card's second line (public, in PUBLIC_ENV_KEYS)
//   PRIVATE_TERMS           extra terms to keep out, separated by "|"
//
// scripts/private-names.ts fails if any private value appears in a tracked file.

export const BRAND = {
  product: process.env.NEXT_PUBLIC_PRODUCT || "SpecSieve",
  ps: process.env.NEXT_PUBLIC_PS || "",
  event: process.env.NEXT_PUBLIC_EVENT || "",
  tagline: process.env.NEXT_PUBLIC_TAGLINE || "See what your spec lets through.",
};

/** "<PS> · <org>", or just the org when no statement ID is set. */
export function orgLine(org: string): string {
  return [BRAND.ps, org].filter(Boolean).join(" · ");
}

/** A page title such as "Timeline · <product>". */
export function pageTitle(page?: string): string {
  return [page, BRAND.product].filter(Boolean).join(" · ");
}
