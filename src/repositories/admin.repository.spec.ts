/**
 * Admin Repository Tests — Global mailbox admin operations
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockPrisma = {
  mailbox: {
    findMany: jest.fn<any>(),
    findUnique: jest.fn<any>(),
    findFirst: jest.fn<any>(),
    update: jest.fn<any>(),
    delete: jest.fn<any>(),
    count: jest.fn<any>(),
    groupBy: jest.fn<any>(),
  },
  domain: {
    findMany: jest.fn<any>(),
    update: jest.fn<any>(),
    delete: jest.fn<any>(),
  },
  customer: {
    findUnique: jest.fn<any>(),
  },
  sequencer: {
    findMany: jest.fn<any>(),
  },
  $queryRaw: jest.fn<any>(),
  impersonationToken: {
    create: jest.fn<any>(),
    findUnique: jest.fn<any>(),
    delete: jest.fn<any>(),
  },
  label: {
    findMany: jest.fn<any>(),
    create: jest.fn<any>(),
  },
  userLabel: {
    findMany: jest.fn<any>(),
    upsert: jest.fn<any>(),
    deleteMany: jest.fn<any>(),
  },
  adminNote: {
    findMany: jest.fn<any>(),
    create: jest.fn<any>(),
    delete: jest.fn<any>(),
  },
};

jest.mock("@/lib/db", () => ({ prisma: mockPrisma }));

import {
  findAllSequencersAdmin,
  findUserIdByCustomerId,
  findAdminMailboxById,
  updateMailboxAdminFields,
  saveMailboxTotpSecret,
  saveMailboxAppPassword,
  confirmMailboxAdmin,
  findDeletedDomains,
  findDeletedMailboxes,
  hardDeleteDomain,
  hardDeleteMailbox,
  restoreDomain,
  restoreMailbox,
  findMailboxesWithActiveNs,
  findAdminMailboxesPaginated,
  countAdminMailboxesByStatus,
  findAdminDomainsForFilter,
  updateMailboxPasswordAdmin,
  toggleMailboxIsAdmin,
  saveMailboxOAuthTokens,
  clearMailboxOAuthTokens,
  findMailboxOAuthFields,
  findAdminUsersPaginated,
  createImpersonationToken,
  consumeImpersonationToken,
  findAllLabels,
  findUserLabels,
  createLabel,
  assignLabelToUser,
  removeLabelFromUser,
  findUserAdminNotes,
  createAdminNote,
  deleteAdminNote,
  updateMailboxEmailAddress,
  markMailboxSenderUsernameCreated,
} from "./admin.repository";

describe("AdminRepository", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  describe("findAllSequencersAdmin", () => {
    it("should return all sequencers globally", async () => {
      mockPrisma.sequencer.findMany.mockResolvedValue([{ id: "seq1" }]);

      const result = await findAllSequencersAdmin();

      expect(result).toHaveLength(1);
    });
  });

  describe("findUserIdByCustomerId", () => {
    it("should resolve userId from customer", async () => {
      mockPrisma.customer.findUnique.mockResolvedValue({ userId: "user_1" });

      const result = await findUserIdByCustomerId("c1");

      expect(result).toBe("user_1");
    });

    it("should return null for unknown customer", async () => {
      mockPrisma.customer.findUnique.mockResolvedValue(null);

      const result = await findUserIdByCustomerId("xxx");

      expect(result).toBeNull();
    });
  });

  describe("findAdminMailboxById", () => {
    it("should find mailbox with full admin fields", async () => {
      mockPrisma.mailbox.findFirst.mockResolvedValue({
        id: "mb1",
        totpSecret: "JBSWY3D",
        appPassword: "xxxx",
      });

      const result = await findAdminMailboxById("mb1");

      expect(result?.totpSecret).toBe("JBSWY3D");
    });
  });

  describe("updateMailboxAdminFields", () => {
    it("should update admin-specific fields", async () => {
      mockPrisma.mailbox.update.mockResolvedValue({ id: "mb1" });

      await updateMailboxAdminFields("mb1", {
        adminNotes: "Setup complete",
      });

      expect(mockPrisma.mailbox.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: "mb1" } }),
      );
    });
  });

  describe("updateMailboxEmailAddress", () => {
    it("should update the emailAddress field", async () => {
      mockPrisma.mailbox.update.mockResolvedValue({ id: "mb1", emailAddress: "nick-saa@send.example.com" });

      await updateMailboxEmailAddress("mb1", "nick-saa@send.example.com");

      expect(mockPrisma.mailbox.update).toHaveBeenCalledWith({
        where: { id: "mb1" },
        data: { emailAddress: "nick-saa@send.example.com" },
      });
    });
  });

  describe("markMailboxSenderUsernameCreated", () => {
    it("sets senderUsernameCreated to true on the mailbox", async () => {
      mockPrisma.mailbox.update.mockResolvedValue({ id: "mb1" });

      await markMailboxSenderUsernameCreated("mb1");

      expect(mockPrisma.mailbox.update).toHaveBeenCalledWith({
        where: { id: "mb1" },
        data: { senderUsernameCreated: true },
      });
    });
  });

  describe("saveMailboxTotpSecret", () => {
    it("should save TOTP secret", async () => {
      mockPrisma.mailbox.update.mockResolvedValue({ id: "mb1" });

      await saveMailboxTotpSecret("mb1", "JBSWY3DPEHPK3PXP");

      expect(mockPrisma.mailbox.update).toHaveBeenCalled();
    });
  });

  describe("saveMailboxAppPassword", () => {
    it("should save app password", async () => {
      mockPrisma.mailbox.update.mockResolvedValue({ id: "mb1" });

      await saveMailboxAppPassword("mb1", "xxxx-xxxx");

      expect(mockPrisma.mailbox.update).toHaveBeenCalled();
    });
  });

  describe("confirmMailboxAdmin", () => {
    it("should populate server config and activate", async () => {
      mockPrisma.mailbox.update.mockResolvedValue({ id: "mb1", status: "ACTIVE" });

      const result = await confirmMailboxAdmin("mb1", {
        smtpHost: "smtp.gmail.com",
        smtpPort: 587,
        smtpUsername: "user@gmail.com",
        smtpPassword: "pass",
        imapHost: "imap.gmail.com",
        imapPort: 993,
        imapUsername: "user@gmail.com",
        imapPassword: "pass",
      });

      expect(result.status).toBe("ACTIVE");
    });
  });

  describe("findDeletedDomains", () => {
    it("should return soft-deleted domains", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([
        { id: "d1", deletedAt: new Date() },
      ]);

      const result = await findDeletedDomains();

      expect(result).toHaveLength(1);
    });
  });

  describe("findDeletedMailboxes", () => {
    it("should return soft-deleted mailboxes", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([
        { id: "mb1", deletedAt: new Date() },
      ]);

      const result = await findDeletedMailboxes();

      expect(result).toHaveLength(1);
    });
  });

  describe("hardDeleteDomain", () => {
    it("should permanently delete domain", async () => {
      mockPrisma.domain.delete.mockResolvedValue({ id: "d1" });

      await hardDeleteDomain("d1");

      expect(mockPrisma.domain.delete).toHaveBeenCalled();
    });
  });

  describe("restoreDomain", () => {
    it("should restore soft-deleted domain", async () => {
      mockPrisma.domain.update.mockResolvedValue({ id: "d1", deletedAt: null });

      const result = await restoreDomain("d1");

      expect(result.deletedAt).toBeNull();
    });
  });

  describe("restoreMailbox", () => {
    it("should restore soft-deleted mailbox", async () => {
      mockPrisma.mailbox.update.mockResolvedValue({ id: "mb1", deletedAt: null });

      const result = await restoreMailbox("mb1");

      expect(result.deletedAt).toBeNull();
    });
  });

  describe("findMailboxesWithActiveNs", () => {
    it("should return mailboxes with active NS domains", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([{ id: "mb1" }]);

      const result = await findMailboxesWithActiveNs();

      expect(result).toHaveLength(1);
    });

    it("should apply status filter", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);

      await findMailboxesWithActiveNs({ statuses: ["ACTIVE"] });

      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: { in: ["ACTIVE"] },
          }),
        }),
      );
    });

    it("should apply provider filter", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);

      await findMailboxesWithActiveNs({ providers: ["GSUITE"] });

      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            provider: { in: ["GSUITE"] },
          }),
        }),
      );
    });

    it("should apply confirmed filter", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);

      await findMailboxesWithActiveNs({ confirmed: true });

      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            adminConfirmed: true,
          }),
        }),
      );
    });

    it("should apply isAdmin filter", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);

      await findMailboxesWithActiveNs({ isAdmin: false });

      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            isAdmin: false,
          }),
        }),
      );
    });

    it("should apply search filter with OR clause", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);

      await findMailboxesWithActiveNs({ search: "test@" });

      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.any(Array),
          }),
        }),
      );
    });

    it("should apply domainId filter", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);

      await findMailboxesWithActiveNs({ domainId: "d1" });

      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            domainId: "d1",
          }),
        }),
      );
    });
  });

  describe("findAdminMailboxesPaginated", () => {
    it("should return paginated admin mailboxes", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([{ id: "mb1" }]);
      mockPrisma.mailbox.count.mockResolvedValue(1);

      const result = await findAdminMailboxesPaginated({});

      expect(result.items).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(result.page).toBe(1);
      expect(result.pageSize).toBe(20);
    });

    it("should calculate skip for page 2", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);
      mockPrisma.mailbox.count.mockResolvedValue(50);

      const result = await findAdminMailboxesPaginated({ page: 2 });

      expect(result.page).toBe(2);
      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 20 }),
      );
    });

    it("should clamp page to minimum of 1", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);
      mockPrisma.mailbox.count.mockResolvedValue(0);

      const result = await findAdminMailboxesPaginated({ page: 0 });

      expect(result.page).toBe(1);
    });
  });

  describe("countAdminMailboxesByStatus", () => {
    it("should return counts grouped by status", async () => {
      mockPrisma.mailbox.groupBy.mockResolvedValue([
        { status: "ACTIVE", _count: { status: 15 } },
        { status: "PENDING", _count: { status: 3 } },
      ]);

      const result = await countAdminMailboxesByStatus({});

      expect(result).toEqual({ ACTIVE: 15, PENDING: 3 });
    });

    it("should return empty record when no mailboxes", async () => {
      mockPrisma.mailbox.groupBy.mockResolvedValue([]);

      const result = await countAdminMailboxesByStatus({});

      expect(result).toEqual({});
    });
  });

  describe("findAdminDomainsForFilter", () => {
    it("should return domains with active NS", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([
        { id: "d1", name: "active.com" },
      ]);

      const result = await findAdminDomainsForFilter();

      expect(result).toHaveLength(1);
    });
  });

  describe("updateMailboxPasswordAdmin", () => {
    it("should update mailbox password", async () => {
      mockPrisma.mailbox.update.mockResolvedValue({ id: "mb1", password: "new-pass" });

      await updateMailboxPasswordAdmin("mb1", "new-pass");

      expect(mockPrisma.mailbox.update).toHaveBeenCalledWith({
        where: { id: "mb1" },
        data: { password: "new-pass" },
      });
    });
  });

  describe("toggleMailboxIsAdmin", () => {
    it("should set isAdmin to true", async () => {
      mockPrisma.mailbox.update.mockResolvedValue({ id: "mb1", isAdmin: true });

      await toggleMailboxIsAdmin("mb1", true);

      expect(mockPrisma.mailbox.update).toHaveBeenCalledWith({
        where: { id: "mb1" },
        data: { isAdmin: true },
      });
    });

    it("should set isAdmin to false", async () => {
      mockPrisma.mailbox.update.mockResolvedValue({ id: "mb1", isAdmin: false });

      await toggleMailboxIsAdmin("mb1", false);

      expect(mockPrisma.mailbox.update).toHaveBeenCalledWith({
        where: { id: "mb1" },
        data: { isAdmin: false },
      });
    });
  });

  describe("hardDeleteMailbox", () => {
    it("should permanently delete mailbox", async () => {
      mockPrisma.mailbox.delete.mockResolvedValue({ id: "mb1" });

      await hardDeleteMailbox("mb1");

      expect(mockPrisma.mailbox.delete).toHaveBeenCalledWith({
        where: { id: "mb1" },
      });
    });
  });

  // ─── OAuth token helpers ───────────────────────────────────────────────────

  describe("saveMailboxOAuthTokens", () => {
    it("should persist access token, refresh token, and expiry", async () => {
      mockPrisma.mailbox.update.mockResolvedValue({ id: "mb1" });
      const expiresAt = new Date(Date.now() + 3_600_000);

      await saveMailboxOAuthTokens("mb1", {
        accessToken: "acc-123",
        refreshToken: "ref-456",
        expiresAt,
      });

      expect(mockPrisma.mailbox.update).toHaveBeenCalledWith({
        where: { id: "mb1" },
        data: {
          oauthAccessToken: "acc-123",
          oauthRefreshToken: "ref-456",
          oauthTokenExpiresAt: expiresAt,
        },
      });
    });
  });

  describe("clearMailboxOAuthTokens", () => {
    it("should set all three OAuth fields to null", async () => {
      mockPrisma.mailbox.update.mockResolvedValue({ id: "mb1" });

      await clearMailboxOAuthTokens("mb1");

      expect(mockPrisma.mailbox.update).toHaveBeenCalledWith({
        where: { id: "mb1" },
        data: {
          oauthAccessToken: null,
          oauthRefreshToken: null,
          oauthTokenExpiresAt: null,
        },
      });
    });
  });

  describe("findMailboxOAuthFields", () => {
    it("should return OAuth token fields for existing mailbox", async () => {
      const expiresAt = new Date();
      mockPrisma.mailbox.findFirst.mockResolvedValue({
        oauthAccessToken: "acc",
        oauthRefreshToken: "ref",
        oauthTokenExpiresAt: expiresAt,
      });

      const result = await findMailboxOAuthFields("mb1");

      expect(result?.oauthAccessToken).toBe("acc");
      expect(result?.oauthRefreshToken).toBe("ref");
      expect(result?.oauthTokenExpiresAt).toBe(expiresAt);
      expect(mockPrisma.mailbox.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: "mb1", deletedAt: null } }),
      );
    });

    it("should return null for unknown mailbox", async () => {
      mockPrisma.mailbox.findFirst.mockResolvedValue(null);
      const result = await findMailboxOAuthFields("unknown");
      expect(result).toBeNull();
    });
  });

  describe("findAdminUsersPaginated", () => {
    const mockUserRow = {
      id: "user_1",
      name: "Alice",
      email: "alice@example.com",
      emailVerified: new Date("2026-01-01"),
      createdAt: new Date("2026-01-01"),
      onboardingCompletedAt: new Date("2026-01-02"),
      phone: "+919876543210",
      phoneVerified: true,
      whatsappConsent: true,
      customerCount: 2,
      domainCount: 4,
      mailboxCount: 8,
    };

    it("should return paginated users with stats", async () => {
      mockPrisma.$queryRaw
        .mockResolvedValueOnce([mockUserRow])
        .mockResolvedValueOnce([{ total: 1 }]);

      const result = await findAdminUsersPaginated();

      expect(result.items).toHaveLength(1);
      expect(result.items[0].email).toBe("alice@example.com");
      expect(result.items[0].customerCount).toBe(2);
      expect(result.items[0].domainCount).toBe(4);
      expect(result.items[0].mailboxCount).toBe(8);
      expect(result.items[0].phone).toBe("+919876543210");
      expect(result.items[0].phoneVerified).toBe(true);
      expect(result.items[0].whatsappConsent).toBe(true);
      expect(result.total).toBe(1);
      expect(result.page).toBe(1);
    });

    it("should default to page 1 when no page given", async () => {
      mockPrisma.$queryRaw
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([{ total: 0 }]);

      const result = await findAdminUsersPaginated({});

      expect(result.page).toBe(1);
      expect(result.items).toHaveLength(0);
    });

    it("should clamp page to minimum of 1 for invalid values", async () => {
      mockPrisma.$queryRaw
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([{ total: 0 }]);

      const result = await findAdminUsersPaginated({ page: -5 });

      expect(result.page).toBe(1);
    });

    it("should pass through search term to query", async () => {
      mockPrisma.$queryRaw
        .mockResolvedValueOnce([mockUserRow])
        .mockResolvedValueOnce([{ total: 1 }]);

      const result = await findAdminUsersPaginated({ search: "alice" });

      expect(result.items[0].name).toBe("Alice");
      expect(mockPrisma.$queryRaw).toHaveBeenCalledTimes(2);
    });

    it("should return empty results when no users match search", async () => {
      mockPrisma.$queryRaw
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([{ total: 0 }]);

      const result = await findAdminUsersPaginated({ search: "nobody" });

      expect(result.items).toHaveLength(0);
      expect(result.total).toBe(0);
    });
  });

  describe("createImpersonationToken", () => {
    it("should persist token and return hex string", async () => {
      mockPrisma.impersonationToken.create.mockResolvedValue({});

      const token = await createImpersonationToken("user_1");

      expect(typeof token).toBe("string");
      expect(token).toHaveLength(64); // 32 bytes → 64 hex chars
      expect(mockPrisma.impersonationToken.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            userId: "user_1",
            token,
          }),
        }),
      );
    });

    it("should set expiresAt approximately 60 seconds in the future", async () => {
      mockPrisma.impersonationToken.create.mockResolvedValue({});
      const before = Date.now();

      await createImpersonationToken("user_1");

      const call = mockPrisma.impersonationToken.create.mock.calls[0][0] as any;
      const expiresAt: Date = call.data.expiresAt;
      const diff = expiresAt.getTime() - before;
      expect(diff).toBeGreaterThan(55_000);
      expect(diff).toBeLessThan(65_000);
    });
  });

  describe("consumeImpersonationToken", () => {
    const validRecord = {
      token: "abc123",
      expiresAt: new Date(Date.now() + 30_000),
      user: { id: "user_1", email: "alice@x.com", name: "Alice" },
    };

    it("should return user and delete token when valid", async () => {
      mockPrisma.impersonationToken.findUnique.mockResolvedValue(validRecord);
      mockPrisma.impersonationToken.delete.mockResolvedValue({});

      const result = await consumeImpersonationToken("abc123");

      expect(result).toEqual({ id: "user_1", email: "alice@x.com", name: "Alice" });
      expect(mockPrisma.impersonationToken.delete).toHaveBeenCalledWith(
        expect.objectContaining({ where: { token: "abc123" } }),
      );
    });

    it("should return null and delete token when expired", async () => {
      const expired = { ...validRecord, expiresAt: new Date(Date.now() - 1000) };
      mockPrisma.impersonationToken.findUnique.mockResolvedValue(expired);
      mockPrisma.impersonationToken.delete.mockResolvedValue({});

      const result = await consumeImpersonationToken("abc123");

      expect(result).toBeNull();
      expect(mockPrisma.impersonationToken.delete).toHaveBeenCalled();
    });

    it("should return null when token does not exist", async () => {
      mockPrisma.impersonationToken.findUnique.mockResolvedValue(null);

      const result = await consumeImpersonationToken("notfound");

      expect(result).toBeNull();
      expect(mockPrisma.impersonationToken.delete).not.toHaveBeenCalled();
    });
  });

  // ─── Labels ───────────────────────────────────────────────────────────────

  describe("findAllLabels", () => {
    it("should return all labels ordered by name", async () => {
      mockPrisma.label.findMany.mockResolvedValue([
        { id: "lbl_1", name: "Hot", color: "#ef4444" },
        { id: "lbl_2", name: "VIP", color: "#6366f1" },
      ]);

      const result = await findAllLabels();

      expect(result).toHaveLength(2);
      expect(mockPrisma.label.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: { name: "asc" } }),
      );
    });
  });

  describe("findUserLabels", () => {
    it("should return labels assigned to a user", async () => {
      mockPrisma.userLabel.findMany.mockResolvedValue([
        { label: { id: "lbl_1", name: "Hot", color: "#ef4444" } },
      ]);

      const result = await findUserLabels("user_1");

      expect(result).toEqual([{ id: "lbl_1", name: "Hot", color: "#ef4444" }]);
      expect(mockPrisma.userLabel.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { userId: "user_1" } }),
      );
    });
  });

  describe("createLabel", () => {
    it("should create label and return it", async () => {
      mockPrisma.label.create.mockResolvedValue({ id: "lbl_new", name: "Test", color: "#000" });

      const result = await createLabel("Test", "#000");

      expect(result.id).toBe("lbl_new");
      expect(mockPrisma.label.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ name: "Test", color: "#000" }) }),
      );
    });

    it("should trim whitespace from name", async () => {
      mockPrisma.label.create.mockResolvedValue({ id: "lbl_x", name: "Trimmed", color: "#000" });

      await createLabel("  Trimmed  ", "#000");

      const call = mockPrisma.label.create.mock.calls[0][0] as any;
      expect(call.data.name).toBe("Trimmed");
    });
  });

  describe("assignLabelToUser", () => {
    it("should upsert the user-label relation", async () => {
      mockPrisma.userLabel.upsert.mockResolvedValue({});

      await assignLabelToUser("user_1", "lbl_1");

      expect(mockPrisma.userLabel.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId_labelId: { userId: "user_1", labelId: "lbl_1" } },
        }),
      );
    });
  });

  describe("removeLabelFromUser", () => {
    it("should delete the user-label relation", async () => {
      mockPrisma.userLabel.deleteMany.mockResolvedValue({ count: 1 });

      await removeLabelFromUser("user_1", "lbl_1");

      expect(mockPrisma.userLabel.deleteMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { userId: "user_1", labelId: "lbl_1" } }),
      );
    });
  });

  // ─── Admin Notes ──────────────────────────────────────────────────────────

  describe("findUserAdminNotes", () => {
    it("should return notes for a user ordered newest first", async () => {
      mockPrisma.adminNote.findMany.mockResolvedValue([
        { id: "note_1", content: "Hello", createdAt: new Date("2026-01-02") },
        { id: "note_2", content: "World", createdAt: new Date("2026-01-01") },
      ]);

      const result = await findUserAdminNotes("user_1");

      expect(result).toHaveLength(2);
      expect(mockPrisma.adminNote.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: "user_1" },
          orderBy: { createdAt: "desc" },
        }),
      );
    });
  });

  describe("createAdminNote", () => {
    it("should create and return a note", async () => {
      const now = new Date();
      mockPrisma.adminNote.create.mockResolvedValue({ id: "note_new", content: "A note", createdAt: now });

      const result = await createAdminNote("user_1", "A note");

      expect(result.id).toBe("note_new");
      expect(result.content).toBe("A note");
    });

    it("should trim whitespace from content", async () => {
      mockPrisma.adminNote.create.mockResolvedValue({ id: "note_x", content: "Trimmed", createdAt: new Date() });

      await createAdminNote("user_1", "  Trimmed  ");

      const call = mockPrisma.adminNote.create.mock.calls[0][0] as any;
      expect(call.data.content).toBe("Trimmed");
    });
  });

  describe("deleteAdminNote", () => {
    it("should delete a note by id", async () => {
      mockPrisma.adminNote.delete.mockResolvedValue({});

      await deleteAdminNote("note_1");

      expect(mockPrisma.adminNote.delete).toHaveBeenCalledWith({ where: { id: "note_1" } });
    });
  });
});
