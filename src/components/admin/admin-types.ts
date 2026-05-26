/** Shared types for the admin module */

export interface AdminMailboxRow {
  readonly id: string;
  readonly emailAddress: string;
  readonly password: string | null;
  readonly provider: string;
  readonly status: string;
  readonly isAdmin: boolean;
  readonly appPassword: string | null;
  readonly totpSecret: string | null;
  readonly smtpHost: string | null;
  readonly smtpPort: number | null;
  readonly smtpUsername: string | null;
  readonly smtpPassword: string | null;
  readonly imapHost: string | null;
  readonly imapPort: number | null;
  readonly imapUsername: string | null;
  readonly imapPassword: string | null;
  readonly adminNotes: string | null;
  readonly adminConfirmed: boolean;
  readonly adminConfirmedAt: string | null;
  readonly oauthAccessToken: string | null;
  readonly oauthTokenExpiresAt: string | null;
  readonly connectionError: string | null;
  readonly lastConnectionCheck: string | null;
  readonly senderUsernameCreated: boolean;
  readonly createdAt: string;
  readonly domainId: string;
  readonly domain: {
    readonly id: string;
    readonly name: string;
    readonly nameserverStatus: string;
    readonly cloudflareZoneId: string | null;
  };
  readonly virtualProfile: {
    readonly id: string;
    readonly firstName: string;
    readonly lastName: string;
    readonly photoUrl: string | null;
  };
  readonly sequencerMailboxes: ReadonlyArray<{
    readonly id: string;
    readonly warmupStatus: string;
    readonly healthStatus: string;
    readonly healthReason: string | null;
    readonly healthCheckedAt: string | null;
    readonly sequencer: {
      readonly id: string;
      readonly name: string;
      readonly type: string;
    };
  }>;
}

export interface AdminSequencerOption {
  readonly id: string;
  readonly name: string;
  readonly type: string;
}
