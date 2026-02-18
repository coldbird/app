// Auth-related TypeScript types and interfaces

export interface ActionResult<T = void> {
  readonly success: boolean;
  readonly data?: T;
  readonly error?: string;
  readonly message?: string;
  readonly fieldErrors?: Record<string, string[]>;
}

export interface UserSummary {
  readonly id: string;
  readonly name: string | null;
  readonly email: string;
  readonly emailVerified: Date | null;
  readonly image: string | null;
}

export interface SessionUser {
  readonly id: string;
  readonly name: string | null;
  readonly email: string;
  readonly image: string | null;
}

export interface VerificationTokenRecord {
  readonly id: string;
  readonly email: string;
  readonly token: string;
  readonly expires: Date;
}

export interface PasswordResetTokenRecord {
  readonly id: string;
  readonly email: string;
  readonly token: string;
  readonly expires: Date;
}
