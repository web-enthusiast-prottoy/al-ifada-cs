import { decideProfitProposal } from "@/lib/profit-distributions";
import { getProfitAdmin, profitErrorResponse, profitResponse } from "../response";

export async function POST(request: Request) {
  try {
    const admin = await getProfitAdmin(request);
    const body: unknown = await request.json().catch(() => null);
    return profitResponse(await decideProfitProposal(body, admin.id));
  } catch (error) {
    return profitErrorResponse(error);
  }
}
