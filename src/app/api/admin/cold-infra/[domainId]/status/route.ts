import { type NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/actions/admin.actions";
import { findColdInfraByDomain } from "@/repositories/cold-infra.repository";
import { advanceProvisionStep } from "@/services/cold-infra-provision.service";

/**
 * GET /api/admin/cold-infra/[domainId]/status
 * Returns current provision status for a domain (read-only).
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ domainId: string }> }
): Promise<NextResponse> {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { domainId } = await params;
  const provision = await findColdInfraByDomain(domainId);
  if (!provision) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({
    status: provision.status,
    failedStep: provision.failedStep,
    stepLog: provision.stepLog,
    errorMessage: provision.errorMessage,
    verificationRecords: provision.verificationRecords,
    systemMailboxesCreated: provision.systemMailboxesCreated,
  });
}

/**
 * POST /api/admin/cold-infra/[domainId]/status
 * Advances the provision state machine by one step.
 */
export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ domainId: string }> }
): Promise<NextResponse> {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { domainId } = await params;

  try {
    const updated = await advanceProvisionStep(domainId);
    return NextResponse.json({
      status: updated.status,
      failedStep: updated.failedStep,
      stepLog: updated.stepLog,
      errorMessage: updated.errorMessage,
      verificationRecords: updated.verificationRecords,
      systemMailboxesCreated: updated.systemMailboxesCreated,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Provision step failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
