import { authenticateRequest } from "@/lib/auth/api-key";
import { ValidationError } from "@/lib/utils/errors";
import { errorResponse, successResponse } from "@/lib/utils/response";
import { leadIdSchema, updateLeadSchema } from "@/lib/validation/lead-schema";
import { LeadService } from "@/services/lead.service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, context: RouteContext) {
  try {
    authenticateRequest(request);

    const { id } = await context.params;
    const parsedId = leadIdSchema.safeParse(id);
    if (!parsedId.success) {
      throw new ValidationError("Invalid lead ID format", parsedId.error.flatten());
    }

    const service = new LeadService();
    const lead = await service.getLeadById(parsedId.data);

    return successResponse(lead, 200);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    authenticateRequest(request);

    const { id } = await context.params;
    const parsedId = leadIdSchema.safeParse(id);
    if (!parsedId.success) {
      throw new ValidationError("Invalid lead ID format", parsedId.error.flatten());
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new ValidationError("Invalid JSON request body");
    }

    const parsedBody = updateLeadSchema.safeParse(rawBody);
    if (!parsedBody.success) {
      throw new ValidationError("Invalid request data", parsedBody.error.flatten());
    }

    const service = new LeadService();
    const updated = await service.updateLead(parsedId.data, parsedBody.data);

    return successResponse(updated, 200);
  } catch (error) {
    return errorResponse(error);
  }
}
