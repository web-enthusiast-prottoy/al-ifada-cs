import { createProfitProposal, listProfitProposals } from "@/lib/profit-distributions";
import { getProfitAdmin, profitErrorResponse, profitPageNumber, profitResponse } from "../response";

export async function GET(request: Request) {
  try {
    const admin = await getProfitAdmin(request);
    return profitResponse(await listProfitProposals(admin.id, profitPageNumber(request)));
  } catch (error) {
    return profitErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const admin = await getProfitAdmin(request);
    const body: unknown = await request.json().catch(() => null);
    const { proposal, created } = await createProfitProposal(body, admin.id);
    return profitResponse({ proposal }, created ? 201 : 200);
  } catch (error) {
    return profitErrorResponse(error);
  }
}
