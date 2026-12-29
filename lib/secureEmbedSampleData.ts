export interface PartnerData {
  accountName: string;
  orders: { reference: string; product: string; status: string }[];
}

/** What /api/secure-embed-data answers once the token has passed its checks. */
export type SecureEmbedData =
  | { status: "ok"; data: PartnerData }
  | { status: "preview"; data: PartnerData }
  | { status: "no_data" };

/** Made up, and shown to your own team in previews. Never a real partner. */
export const PREVIEW_DATA: PartnerData = {
  accountName: "Sample partner",
  orders: [
    { reference: "SAMPLE-1", product: "Sample product", status: "Shipped" },
    { reference: "SAMPLE-2", product: "Sample product", status: "In progress" },
  ],
};

// PLACEHOLDER: made-up data, keyed by the Journeybee partner id. To try the page
// with a real partner, replace one of these ids with that partner's id.
const PLACEHOLDER_DATA = new Map<string, PartnerData>([
  [
    "00000000-0000-4000-8000-000000000001",
    {
      accountName: "Example Partner One",
      orders: [
        { reference: "ONE-1001", product: "Starter kit", status: "Shipped" },
        { reference: "ONE-1002", product: "Annual plan", status: "In progress" },
      ],
    },
  ],
  [
    "00000000-0000-4000-8000-000000000002",
    {
      accountName: "Example Partner Two",
      orders: [
        { reference: "TWO-2001", product: "Annual plan", status: "Shipped" },
      ],
    },
  ],
]);

/**
 * YOUR LOOKUP GOES HERE. Replace the body with a query on your own database,
 * filtered by this partner id. Store the Journeybee partner id on your own
 * account record to match the two. Never use an id from the page or the link.
 */
export const findDataForPartner = async (
  partnerId: string,
): Promise<PartnerData | null> => PLACEHOLDER_DATA.get(partnerId) ?? null;
