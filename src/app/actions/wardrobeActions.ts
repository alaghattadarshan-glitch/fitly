"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/clerk";
import { createClient } from "@/lib/supabase/server";
import { wardrobeRepository, WardrobeItemRow } from "@/lib/db/repositories/wardrobeRepository";

async function resolveUserId(): Promise<string | null> {
  const clerkUser = await getCurrentUser();
  if (clerkUser) return clerkUser.userId;
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    return user?.id ?? null;
  } catch {
    return null;
  }
}

export async function listWardrobeItemsAction(): Promise<{
  items: WardrobeItemRow[];
  isAuthenticated: boolean;
}> {
  const userId = await resolveUserId();
  if (!userId) {
    return { items: [], isAuthenticated: false };
  }
  const items = await wardrobeRepository.listByUserId(userId);
  return { items, isAuthenticated: true };
}

export async function addWardrobeItemAction(input: {
  brandName: string;
  productName: string;
  category: string;
  sizePurchased: string;
  fitPreference: "Slim" | "Regular" | "Relaxed" | "Oversized";
  fitFeedback: "perfect" | "slightly_tight" | "slightly_loose" | "too_tight" | "too_loose" | null;
  purchaseDate?: string | null;
  notes?: string | null;
}): Promise<{ success: boolean; item?: WardrobeItemRow; error?: string }> {
  const userId = await resolveUserId();
  if (!userId) {
    return { success: false, error: "Please sign in to save garments to your Fit Wardrobe." };
  }

  if (!input.brandName.trim() || !input.productName.trim() || !input.sizePurchased.trim()) {
    return { success: false, error: "Brand, product name, and size purchased are required." };
  }

  const item = await wardrobeRepository.createItem(userId, {
    brand_name: input.brandName.trim(),
    product_name: input.productName.trim(),
    category: input.category || "t-shirts",
    size_purchased: input.sizePurchased.trim(),
    fit_preference: input.fitPreference || "Regular",
    fit_feedback: input.fitFeedback || null,
    purchase_date: input.purchaseDate || null,
    notes: input.notes?.trim() || null,
  });

  revalidatePath("/dashboard/my-fit-wardrobe");
  return { success: true, item };
}

export async function deleteWardrobeItemAction(itemId: string): Promise<{ success: boolean; error?: string }> {
  const userId = await resolveUserId();
  if (!userId) {
    return { success: false, error: "Authentication required." };
  }
  const ok = await wardrobeRepository.deleteItem(userId, itemId);
  revalidatePath("/dashboard/my-fit-wardrobe");
  return { success: ok };
}
