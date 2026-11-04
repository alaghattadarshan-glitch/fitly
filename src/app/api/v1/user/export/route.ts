import { NextResponse } from "next/server";
import { exportUserDataAction } from "@/app/actions/privacyActions";

export async function GET() {
  const result = await exportUserDataAction();

  if (!result.success) {
    return NextResponse.json(
      { error: result.error || "Failed to generate personal data export.", code: "UNAUTHORIZED" },
      { status: 401 }
    );
  }

  return NextResponse.json(result.data, {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="fitly_user_data_export_${Date.now()}.json"`,
    },
  });
}

