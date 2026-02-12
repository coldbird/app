-- AlterTable: Rename POP columns to IMAP (preserving existing data)
ALTER TABLE "Mailbox" RENAME COLUMN "popHost" TO "imapHost";
ALTER TABLE "Mailbox" RENAME COLUMN "popPort" TO "imapPort";
ALTER TABLE "Mailbox" RENAME COLUMN "popUsername" TO "imapUsername";
ALTER TABLE "Mailbox" RENAME COLUMN "popPassword" TO "imapPassword";
