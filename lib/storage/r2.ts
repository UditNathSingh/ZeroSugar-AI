import crypto from "crypto";

export interface R2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
}

export function getR2Config(): R2Config | null {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucketName = process.env.R2_BUCKET_NAME;

  if (!accountId || !accessKeyId || !secretAccessKey || !bucketName) {
    return null;
  }

  return { accountId, accessKeyId, secretAccessKey, bucketName };
}

/**
 * Generates an unguessable private R2 object key scoped to the userId
 * with the uploads/ prefix (matching the 7-day R2 Object Lifecycle Rule).
 */
export function buildSafeUploadKey(userId: string, extension: string): string {
  const safeUserId = userId.replace(/[^a-zA-Z0-9-]/g, "");
  const safeExt = extension.replace(/[^a-z0-9]/gi, "").toLowerCase();
  return `uploads/${safeUserId}/${crypto.randomUUID()}.${safeExt}`;
}

export function getR2ObjectExpiryIso(days = 7): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}
