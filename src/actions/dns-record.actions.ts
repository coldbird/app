"use server";

import type { ActionResult } from "@/types";
import type { DnsRecord, DnsEditSession, SecurityLevel } from "@/types/dns-record.types";
import {
  createDnsRecordSchema,
  updateDnsRecordSchema,
  deleteDnsRecordSchema,
  verifyDnsOtpSchema,
  setSecurityLevelSchema,
} from "@/lib/validators/dns-record";
import {
  getDnsRecords,
  createDnsRecord,
  updateDnsRecord,
  deleteDnsRecord,
  requestDnsEditOtp,
  verifyDnsEditOtp,
  getDnsEditSession,
  getDomainSecurityLevel,
  setDomainSecurityLevel,
} from "@/services/dns-record.service";
import { withAuth, withAuthValidation } from "@/actions/helpers";

export async function listDnsRecordsAction(
  domainId: string,
): Promise<ActionResult<DnsRecord[]>> {
  return withAuth((userId) => getDnsRecords(domainId, userId));
}

export async function createDnsRecordAction(
  rawData: unknown,
): Promise<ActionResult<DnsRecord>> {
  return withAuthValidation(createDnsRecordSchema, rawData, (data, userId) =>
    createDnsRecord(data.domainId, userId, {
      type: data.type,
      name: data.name,
      content: data.content,
      ttl: data.ttl,
      proxied: data.proxied,
      priority: data.priority,
    }),
  );
}

export async function updateDnsRecordAction(
  rawData: unknown,
): Promise<ActionResult<DnsRecord>> {
  return withAuthValidation(updateDnsRecordSchema, rawData, (data, userId) =>
    updateDnsRecord(data.domainId, userId, data.recordId, {
      type: data.type,
      name: data.name,
      content: data.content,
      ttl: data.ttl,
      proxied: data.proxied,
      priority: data.priority,
    }),
  );
}

export async function deleteDnsRecordAction(
  rawData: unknown,
): Promise<ActionResult> {
  return withAuthValidation(deleteDnsRecordSchema, rawData, (data, userId) =>
    deleteDnsRecord(data.domainId, userId, data.recordId),
  );
}

export async function requestDnsEditOtpAction(
  domainId: string,
): Promise<ActionResult> {
  return withAuth((userId) => requestDnsEditOtp(domainId, userId));
}

export async function verifyDnsEditOtpAction(
  rawData: unknown,
): Promise<ActionResult<DnsEditSession>> {
  return withAuthValidation(verifyDnsOtpSchema, rawData, (data, userId) =>
    verifyDnsEditOtp(data.domainId, userId, data.code),
  );
}

export async function getDnsEditSessionAction(
  domainId: string,
): Promise<ActionResult<DnsEditSession>> {
  return withAuth((userId) => getDnsEditSession(domainId, userId));
}

export async function getSecurityLevelAction(
  domainId: string,
): Promise<ActionResult<{ level: SecurityLevel }>> {
  return withAuth((userId) => getDomainSecurityLevel(domainId, userId));
}

export async function setSecurityLevelAction(
  rawData: unknown,
): Promise<ActionResult> {
  return withAuthValidation(setSecurityLevelSchema, rawData, (data, userId) =>
    setDomainSecurityLevel(data.domainId, userId, data.level as SecurityLevel),
  );
}
