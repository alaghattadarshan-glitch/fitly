import { RetailerAdapter } from "./adapterTypes";
import { ZaraAdapter } from "./zara.adapter";
import { HmAdapter } from "./hm.adapter";
import { NikeAdapter } from "./nike.adapter";
import { AdidasAdapter } from "./adidas.adapter";
import { UniqloAdapter } from "./uniqlo.adapter";
import { LevisAdapter } from "./levis.adapter";
import { GenericRetailerAdapter } from "./generic.adapter";

export * from "./adapterTypes";
export * from "./zara.adapter";
export * from "./hm.adapter";
export * from "./nike.adapter";
export * from "./adidas.adapter";
export * from "./uniqlo.adapter";
export * from "./levis.adapter";
export * from "./generic.adapter";

const SPECIFIC_ADAPTERS: RetailerAdapter[] = [
  new ZaraAdapter(),
  new HmAdapter(),
  new NikeAdapter(),
  new AdidasAdapter(),
  new UniqloAdapter(),
  new LevisAdapter(),
];

const GENERIC_ADAPTER = new GenericRetailerAdapter();

/**
 * Find the most specific retailer adapter for a given URL
 */
export function getRetailerAdapter(url: URL): RetailerAdapter {
  for (const adapter of SPECIFIC_ADAPTERS) {
    if (adapter.canHandle(url)) {
      return adapter;
    }
  }
  return GENERIC_ADAPTER;
}

