/**
 * FITLY Authenticity Repository
 *
 * Manages official brand products, authorized sellers, authenticity investigations,
 * physical verification uploads (strictly isolated per user), and admin audit logs.
 */

import { query, isNeonConfigured } from "../client";
import {
  AuthenticityReport,
  DataOrigin,
  OfficialBrandProductRecord,
  PhysicalUploadVerification,
} from "@/lib/authenticity/types";

export interface AuthorizedSellerRecord {
  id: string;
  brandName: string;
  sellerName: string;
  marketplace: string | null;
  gstin: string | null;
  authorizationSourceUrl: string | null;
  dataOrigin?: DataOrigin;
  verificationStatus: "verified" | "unverified" | "disputed";
}

export interface StoredInvestigation {
  id: string;
  userId: string | null;
  report: AuthenticityReport;
  createdAt: string;
}

// Seeded authoritative reference catalog (clearly attributed to public brand specs)
const SEED_OFFICIAL_PRODUCTS: OfficialBrandProductRecord[] = [
  {
    id: "off-adidas-ultraboost",
    brandName: "Adidas",
    productName: "Adidas Ultraboost Light Running Shoes",
    category: "Running Shoes",
    productDomain: "footwear",
    modelNumber: "HQ6339",
    articleNumber: "HQ6339",
    manufacturerSku: "ADI-UB-HQ6339",
    colourway: "Core Black / Core Black / Cloud White",
    officialMrpInr: 18999,
    officialCurrentPriceInr: 18999,
    specifications: {
      Upper: "PRIMEKNIT+ textile upper",
      Midsole: "Light BOOST",
      Outsole: "Continental Rubber",
      Closure: "Lace closure",
    },
    officialUrl: "https://www.adidas.co.in/ultraboost-light-shoes/HQ6339.html",
    officialImageUrl: null,
    sourceName: "Adidas India Reference Spec (Seeded Dev Reference)",
    dataOrigin: "seeded_development_data",
    verificationStatus: "verified",
    lastVerifiedAt: "2026-11-01T00:00:00.000Z",
  },
  {
    id: "off-nike-air-force-1",
    brandName: "Nike",
    productName: "Nike Air Force 1 '07",
    category: "Lifestyle Sneakers",
    productDomain: "footwear",
    modelNumber: "CW2288-111",
    articleNumber: "CW2288-111",
    manufacturerSku: "NK-AF1-CW2288-111",
    colourway: "White / White",
    officialMrpInr: 7495,
    officialCurrentPriceInr: 7495,
    specifications: {
      Upper: "Stitched leather overlays",
      Cushioning: "Nike Air cushioning",
      Outsole: "Rubber outsole with pivot circles",
    },
    officialUrl: "https://www.nike.com/in/t/air-force-1-07-shoes-WrLlWX/CW2288-111",
    officialImageUrl: null,
    sourceName: "Nike India Reference Spec (Seeded Dev Reference)",
    dataOrigin: "seeded_development_data",
    verificationStatus: "verified",
    lastVerifiedAt: "2026-11-01T00:00:00.000Z",
  },
  {
    id: "off-levis-501",
    brandName: "Levi's",
    productName: "Levi's 501 Original Fit Men's Jeans",
    category: "Jeans",
    productDomain: "clothing",
    modelNumber: "00501-0114",
    articleNumber: "00501-0114",
    manufacturerSku: "LEV-501-0114",
    colourway: "Medium Indigo",
    officialMrpInr: 4599,
    officialCurrentPriceInr: 4599,
    specifications: {
      Fabric: "100% Cotton Non-Stretch Denim",
      Fit: "Regular through thigh, straight leg",
      Closure: "Signature button fly",
    },
    officialUrl: "https://www.levi.in/501-original-fit-jeans/005010114",
    officialImageUrl: null,
    sourceName: "Levi's India Reference Spec (Seeded Dev Reference)",
    dataOrigin: "seeded_development_data",
    verificationStatus: "verified",
    lastVerifiedAt: "2026-11-01T00:00:00.000Z",
  },
  {
    id: "off-puma-velocity",
    brandName: "Puma",
    productName: "PUMA Velocity NITRO 3 Running Shoes",
    category: "Running Shoes",
    productDomain: "footwear",
    modelNumber: "377748-01",
    articleNumber: "377748-01",
    manufacturerSku: "PM-VN3-37774801",
    colourway: "Sun Stream / Sunset Glow / Puma Black",
    officialMrpInr: 11999,
    officialCurrentPriceInr: 11999,
    specifications: {
      Midsole: "NITROFOAM",
      Outsole: "PUMAGRIP rubber compound",
      Drop: "10mm heel-to-toe",
    },
    officialUrl: "https://in.puma.com/in/en/pd/velocity-nitro-3-mens-running-shoes/377748",
    officialImageUrl: null,
    sourceName: "PUMA India Reference Spec (Seeded Dev Reference)",
    dataOrigin: "seeded_development_data",
    verificationStatus: "verified",
    lastVerifiedAt: "2026-11-01T00:00:00.000Z",
  },
  {
    id: "off-reebok-classic",
    brandName: "Reebok",
    productName: "Reebok Classic Leather Shoes",
    category: "Lifestyle Sneakers",
    productDomain: "footwear",
    modelNumber: "49799",
    articleNumber: "49799",
    manufacturerSku: "RBK-CL-49799",
    colourway: "White / Gum",
    specifications: { Upper: "Soft garment leather", Midsole: "Die-cut EVA", Outsole: "High-abrasion rubber" },
    officialUrl: "https://www.reebok.in/classic-leather-shoes/49799",
    officialImageUrl: null,
    sourceName: "Reebok India Reference Spec (Seeded)",
    verificationStatus: "verified",
    lastVerifiedAt: "2026-11-01T00:00:00.000Z",
  },
  {
    id: "off-nb-574",
    brandName: "New Balance",
    productName: "New Balance 574 Core",
    category: "Lifestyle Sneakers",
    productDomain: "footwear",
    modelNumber: "ML574EVG",
    articleNumber: "ML574EVG",
    manufacturerSku: "NB-574-ML574EVG",
    colourway: "Grey / White",
    specifications: { Cushioning: "ENCAP midsole cushioning", Upper: "Suede and mesh" },
    officialUrl: "https://www.newbalance.com/pd/574-core/ML574V3-40377.html",
    officialImageUrl: null,
    sourceName: "New Balance Reference Spec (Seeded)",
    verificationStatus: "verified",
    lastVerifiedAt: "2026-11-01T00:00:00.000Z",
  },
  {
    id: "off-zara-tee",
    brandName: "Zara",
    productName: "Zara Heavyweight Cotton T-Shirt",
    category: "T-shirts",
    productDomain: "clothing",
    modelNumber: "1887/410",
    articleNumber: "1887/410",
    manufacturerSku: "ZARA-1887-410",
    colourway: "Ecru",
    specifications: { Fabric: "100% Cotton", Neckline: "Ribbed crew neck" },
    officialUrl: "https://www.zara.com/in/en/heavyweight-cotton-t-shirt-p01887410.html",
    officialImageUrl: null,
    sourceName: "Zara India Reference Spec (Seeded)",
    verificationStatus: "verified",
    lastVerifiedAt: "2026-11-01T00:00:00.000Z",
  },
  {
    id: "off-hm-hoodie",
    brandName: "H&M",
    productName: "H&M Relaxed Fit Hoodie",
    category: "Hoodies",
    productDomain: "clothing",
    modelNumber: "0970819001",
    articleNumber: "0970819001",
    manufacturerSku: "HM-0970819001",
    colourway: "Black",
    specifications: { Fabric: "Cotton-blend sweatshirt fabric", Fit: "Relaxed fit" },
    officialUrl: "https://www2.hm.com/en_in/productpage.0970819001.html",
    officialImageUrl: null,
    sourceName: "H&M India Reference Spec (Seeded)",
    verificationStatus: "verified",
    lastVerifiedAt: "2026-11-01T00:00:00.000Z",
  },
];

const SEED_AUTHORIZED_SELLERS: AuthorizedSellerRecord[] = [
  {
    id: "auth-adidas-india",
    brandName: "Adidas",
    sellerName: "adidas India Marketing Private Limited",
    marketplace: "amazon_india",
    gstin: null,
    authorizationSourceUrl: "https://www.adidas.co.in",
    dataOrigin: "seeded_development_data",
    verificationStatus: "verified",
  },
  {
    id: "auth-puma-india",
    brandName: "Puma",
    sellerName: "PUMA Sports India Pvt Ltd",
    marketplace: "flipkart",
    gstin: null,
    authorizationSourceUrl: "https://in.puma.com",
    dataOrigin: "seeded_development_data",
    verificationStatus: "verified",
  },
  {
    id: "auth-levis-india",
    brandName: "Levi's",
    sellerName: "Levi Strauss (India) Pvt Ltd",
    marketplace: "myntra",
    gstin: null,
    authorizationSourceUrl: "https://www.levi.in",
    dataOrigin: "seeded_development_data",
    verificationStatus: "verified",
  },
];

const inMemoryOfficialProducts = [...SEED_OFFICIAL_PRODUCTS];
const inMemoryAuthorizedSellers = [...SEED_AUTHORIZED_SELLERS];
const inMemoryInvestigations = new Map<string, StoredInvestigation>();
const inMemoryPhysicalUploads = new Map<string, PhysicalUploadVerification[]>();

export const authenticityRepository = {
  async listOfficialProducts(brandName?: string): Promise<OfficialBrandProductRecord[]> {
    if (isNeonConfigured()) {
      try {
        const rows = brandName
          ? await query<Record<string, unknown>>(
              `SELECT * FROM public.official_brand_products WHERE LOWER(brand_name) = LOWER($1)`,
              [brandName]
            )
          : await query<Record<string, unknown>>(`SELECT * FROM public.official_brand_products`);
        if (rows.length > 0) {
          return rows.map((r) => ({
            id: String(r.id),
            brandName: String(r.brand_name),
            productName: String(r.product_name),
            category: String(r.category),
            productDomain: r.product_domain as OfficialBrandProductRecord["productDomain"],
            modelNumber: (r.model_number as string) ?? null,
            articleNumber: (r.article_number as string) ?? null,
            manufacturerSku: (r.manufacturer_sku as string) ?? null,
            colourway: (r.colourway as string) ?? null,
            specifications: (r.specifications as Record<string, string>) ?? {},
            officialUrl: String(r.official_url || ""),
            officialImageUrl: (r.official_image_url as string) ?? null,
            sourceName: String(r.source_name || "Official Brand Catalog"),
            verificationStatus: r.verification_status as OfficialBrandProductRecord["verificationStatus"],
            lastVerifiedAt: String(r.last_verified_at),
          }));
        }
      } catch {
        // Fallback to reference seed
      }
    }
    return brandName
      ? inMemoryOfficialProducts.filter((p) => p.brandName.toLowerCase() === brandName.toLowerCase())
      : [...inMemoryOfficialProducts];
  },

  async findAuthorizedSeller(brandName: string, sellerName: string): Promise<AuthorizedSellerRecord | null> {
    const bNorm = brandName.trim().toLowerCase();
    const sNorm = sellerName.trim().toLowerCase();
    if (!bNorm || !sNorm) return null;

    if (isNeonConfigured()) {
      try {
        const rows = await query<Record<string, unknown>>(
          `SELECT * FROM public.authorized_sellers
           WHERE LOWER(brand_name) = $1 AND LOWER(seller_name) = $2 AND verification_status = 'verified'
           LIMIT 1`,
          [bNorm, sNorm]
        );
        if (rows[0]) {
          const r = rows[0];
          return {
            id: String(r.id),
            brandName: String(r.brand_name),
            sellerName: String(r.seller_name),
            marketplace: (r.marketplace as string) ?? null,
            gstin: (r.gstin as string) ?? null,
            authorizationSourceUrl: (r.authorization_source_url as string) ?? null,
            verificationStatus: "verified",
          };
        }
      } catch {
        // Fallback
      }
    }

    return (
      inMemoryAuthorizedSellers.find(
        (s) =>
          s.brandName.toLowerCase() === bNorm &&
          s.sellerName.toLowerCase() === sNorm &&
          s.verificationStatus === "verified"
      ) || null
    );
  },

  async saveInvestigation(userId: string | null, report: AuthenticityReport): Promise<StoredInvestigation> {
    const record: StoredInvestigation = {
      id: report.investigationId,
      userId,
      report,
      createdAt: report.createdAt,
    };

    if (isNeonConfigured()) {
      try {
        await query(
          `INSERT INTO public.authenticity_investigations
           (id, user_id, listing_url, marketplace, brand_name, product_title, seller_name, article_number, model_number, listing_data, official_match, seller_verification, evidence_items, internal_evidence_score, assessment_outcome, admin_review_status, report_payload)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)`,
          [
            report.investigationId,
            userId,
            report.listing.listingUrl,
            report.listing.marketplace,
            report.listing.brandName,
            report.listing.productTitle,
            report.listing.sellerName,
            report.listing.articleNumber,
            report.listing.modelNumber,
            JSON.stringify(report.listing),
            JSON.stringify(report.officialComparison),
            JSON.stringify(report.sellerVerification),
            JSON.stringify(report.evidenceItems),
            report.internalEvidenceScore,
            report.outcome,
            report.adminReviewStatus,
            JSON.stringify(report),
          ]
        );
      } catch {
        // Fallback in-memory
      }
    }

    inMemoryInvestigations.set(report.investigationId, record);
    return record;
  },

  async listInvestigationsByUser(userId: string): Promise<StoredInvestigation[]> {
    return Array.from(inMemoryInvestigations.values())
      .filter((inv) => inv.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async listAllInvestigationsForAdmin(): Promise<StoredInvestigation[]> {
    return Array.from(inMemoryInvestigations.values()).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  },

  async getInvestigationForUser(investigationId: string, userId: string): Promise<StoredInvestigation | null> {
    const inv = inMemoryInvestigations.get(investigationId);
    if (!inv || inv.userId !== userId) return null;
    return inv;
  },

  async addPhysicalUpload(
    userId: string,
    investigationId: string,
    upload: PhysicalUploadVerification
  ): Promise<PhysicalUploadVerification | null> {
    const inv = inMemoryInvestigations.get(investigationId);
    if (!inv || inv.userId !== userId) return null;
    const existing = inMemoryPhysicalUploads.get(investigationId) || [];
    inMemoryPhysicalUploads.set(investigationId, [upload, ...existing]);
    inv.report.physicalUploads = [upload, ...inv.report.physicalUploads];
    return upload;
  },

  async reviewInvestigation(params: {
    investigationId: string;
    adminUserId: string;
    status: "verified" | "disputed";
    notes?: string;
  }): Promise<StoredInvestigation | null> {
    const inv = inMemoryInvestigations.get(params.investigationId);
    if (!inv) return null;
    inv.report.adminReviewStatus = params.status;
    return inv;
  },

  async addOfficialProduct(product: Omit<OfficialBrandProductRecord, "id" | "lastVerifiedAt">): Promise<OfficialBrandProductRecord> {
    const rec: OfficialBrandProductRecord = {
      ...product,
      id: `off_${Math.random().toString(36).slice(2, 10)}`,
      lastVerifiedAt: new Date().toISOString(),
    };
    inMemoryOfficialProducts.unshift(rec);
    return rec;
  },
};
