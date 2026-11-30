import { authenticateRequest } from "@/lib/auth/api-key";
import { ValidationError } from "@/lib/utils/errors";
import { errorResponse, successResponse } from "@/lib/utils/response";
import { createLeadSchema, listLeadsQuerySchema } from "@/lib/validation/lead-schema";
import { LeadService } from "@/services/lead.service";

export async function GET(request: Request) {
  try {
    authenticateRequest(request);

    const { searchParams } = new URL(request.url);
    const rawQuery = Object.fromEntries(searchParams.entries());
    const parsed = listLeadsQuerySchema.safeParse(rawQuery);

    if (!parsed.success) {
      throw new ValidationError("Invalid query parameters", parsed.error.flatten());
    }

    const service = new LeadService();
    const result = await service.listLeads(parsed.data);

    return successResponse(result.items, 200, { pagination: result.pagination });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    authenticateRequest(request);

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new ValidationError("Invalid JSON request body");
    }

    const parsed = createLeadSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new ValidationError("Invalid request data", parsed.error.flatten());
    }

    const service = new LeadService();
    const lead = await service.createLead(parsed.data);

    return successResponse(lead, 201);
  } catch (error) {
    return errorResponse(error);
  }
}
