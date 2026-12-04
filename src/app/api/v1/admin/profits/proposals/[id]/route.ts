import { getProfitProposal, ProfitDistributionError } from "@/lib/profit-distributions";
import { getProfitAdmin, profitErrorResponse, profitPageNumber, profitResponse } from "../../response";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await getProfitAdmin(request);
    const { id } = await params;
    if (!id || id.length > 64) throw new ProfitDistributionError(404, "বণ্টনের প্রস্তাব পাওয়া যায়নি।");
    return profitResponse(await getProfitProposal(id, admin.id, profitPageNumber(request)));
  } catch (error) {
    return profitErrorResponse(error);
  }
}
