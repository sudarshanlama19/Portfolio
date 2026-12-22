import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';

const { Pool } = pg;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export type DeliveryChannel = 'smtp' | 'formsubmit' | 'inbox_storage' | 'failed';

export interface OwnerCredentialRecord {
  passwordHash: string;
  salt: string;
  algorithm: string;
  updatedAt: string;
}

export interface SessionRecord {
  tokenHash: string;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
}

export interface ContactMessageRecord {
  id: string;
  name: string;
  maskedEmail: string;
  subject: string;
  encryptedPayload: string;
  salt: string;
  iv: string;
  authTag: string;
  checksum: string;
  timestamp: string;
  deliveredVia: DeliveryChannel;
  securityProtocol: 'AES-256-GCM-ENCRYPTED';
}

export interface ProfileAssetRecord {
  assetKey: string;
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  byteLength: number;
  dataBase64: string;
  updatedAt: string;
}

export interface StorageInfo {
  mode: 'postgres' | 'file';
  connected: boolean;
  persistent: boolean;
}

const isProduction = process.env.NODE_ENV === 'production';

function getPostgresUrl(): string {
  const raw = (process.env.DATABASE_URL || '').trim();
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'postgres:' || parsed.protocol === 'postgresql:') {
      return raw;
    }
  } catch {
    // Ignore invalid placeholder values
  }
  return '';
}

function shouldUseSsl(connectionString: string): boolean | { rejectUnauthorized: boolean } {
  const flag = (process.env.DATABASE_SSL || '').trim().toLowerCase();
  if (flag === 'false' || flag === '0' || flag === 'disable') return false;
  if (flag === 'true' || flag === '1' || flag === 'require') {
    return { rejectUnauthorized: process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== 'false' };
  }
  try {
    const host = new URL(connectionString).hostname;
    if (host === 'localhost' || host === '127.0.0.1' || host === '::1') return false;
  } catch {
    return false;
  }
  return { rejectUnauthorized: true };
}

function atomicWriteJson(filePath: string, data: unknown): void {
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, filePath);
}

function readJsonFile<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf-8');
    if (!raw.trim()) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export class PortfolioStorage {
  private pool: pg.Pool | null = null;
  private mode: 'postgres' | 'file' = 'file';
  private connected = false;

  private readonly dataDir: string;
  private readonly ownerFile: string;
  private readonly sessionsFile: string;
  private readonly messagesFile: string;
  private readonly profileFile: string;

  constructor() {
    this.dataDir = process.env.DATA_DIR
      ? path.resolve(process.env.DATA_DIR)
      : isProduction
        ? '/tmp/data'
        : path.join(__dirname, '..', 'data');

    this.ownerFile = path.join(this.dataDir, 'owner_credentials.json');
    this.sessionsFile = path.join(this.dataDir, 'owner_sessions.json');
    this.messagesFile = path.join(this.dataDir, 'messages.json');
    this.profileFile = path.join(this.dataDir, 'custom_profile.json');
  }

  private ensureLocalFiles(): void {
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }
    if (!fs.existsSync(this.messagesFile)) {
      atomicWriteJson(this.messagesFile, []);
    }
    if (!fs.existsSync(this.sessionsFile)) {
      atomicWriteJson(this.sessionsFile, []);
    }
  }

  async init(): Promise<StorageInfo> {
    const pgUrl = getPostgresUrl();
    if (pgUrl) {
      try {
        const pool = new Pool({
          connectionString: pgUrl,
          ssl: shouldUseSsl(pgUrl),
          max: 10,
          idleTimeoutMillis: 30_000,
          connectionTimeoutMillis: 5_000,
        });

        await pool.query('SELECT 1');

        const schemaPath = path.join(__dirname, 'schema.sql');
        if (fs.existsSync(schemaPath)) {
          const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
          await pool.query(schemaSql);
        }

        this.pool = pool;
        this.mode = 'postgres';
        this.connected = true;
        console.log('[Storage] Connected to PostgreSQL database and verified schema.');
        return this.getInfo();
      } catch (err) {
        console.error('[Storage] PostgreSQL connection failed; falling back to local file store:', (err as Error).message);
        this.pool = null;
      }
    }

    this.ensureLocalFiles();
    this.mode = 'file';
    this.connected = true;
    if (isProduction) {
      console.warn(
        '[Storage Notice] DATABASE_URL is not configured. Using local file storage in ' +
          this.dataDir +
          '. Configure PostgreSQL (DATABASE_URL) for durable production storage across redeploys.'
      );
    }
    return this.getInfo();
  }

  getInfo(): StorageInfo {
    return {
      mode: this.mode,
      connected: this.connected,
      persistent: this.mode === 'postgres' || Boolean(process.env.DATA_DIR),
    };
  }

  async close(): Promise<void> {
    if (this.pool) {
      await this.pool.end();
      this.pool = null;
      this.connected = false;
    }
  }

  // ---- Owner Credentials ----

  async getOwnerCredential(): Promise<OwnerCredentialRecord | null> {
    if (this.mode === 'postgres' && this.pool) {
      const result = await this.pool.query(
        'SELECT password_hash, salt, algorithm, updated_at FROM owner_credentials WHERE id = 1'
      );
      if (result.rowCount === 0) return null;
      const row = result.rows[0];
      return {
        passwordHash: row.password_hash,
        salt: row.salt,
        algorithm: row.algorithm,
        updatedAt: new Date(row.updated_at).toISOString(),
      };
    }

    return readJsonFile<OwnerCredentialRecord | null>(this.ownerFile, null);
  }

  async setOwnerCredential(passwordHash: string, salt: string, algorithm = 'scrypt'): Promise<boolean> {
    const updatedAt = new Date().toISOString();

    if (this.mode === 'postgres' && this.pool) {
      // Atomic insert-only first-run setup: refuses to overwrite existing credential
      const result = await this.pool.query(
        `INSERT INTO owner_credentials (id, password_hash, salt, algorithm, updated_at)
         VALUES (1, $1, $2, $3, $4)
         ON CONFLICT (id) DO NOTHING
         RETURNING id`,
        [passwordHash, salt, algorithm, updatedAt]
      );
      return (result.rowCount ?? 0) > 0;
    }

    this.ensureLocalFiles();
    if (fs.existsSync(this.ownerFile)) {
      return false;
    }
    const record: OwnerCredentialRecord = { passwordHash, salt, algorithm, updatedAt };
    atomicWriteJson(this.ownerFile, record);
    return true;
  }

  // ---- Sessions ----

  async createSession(tokenHash: string, expiresAtIso: string): Promise<void> {
    const now = new Date().toISOString();

    if (this.mode === 'postgres' && this.pool) {
      await this.pool.query(
        `INSERT INTO owner_sessions (token_hash, created_at, last_seen_at, expires_at)
         VALUES ($1, $2, $2, $3)`,
        [tokenHash, now, expiresAtIso]
      );
      return;
    }

    this.ensureLocalFiles();
    const sessions = readJsonFile<SessionRecord[]>(this.sessionsFile, []).filter(
      (s) => Date.parse(s.expiresAt) > Date.now()
    );
    sessions.push({ tokenHash, createdAt: now, lastSeenAt: now, expiresAt: expiresAtIso });
    atomicWriteJson(this.sessionsFile, sessions.slice(-25));
  }

  async getSession(tokenHash: string): Promise<SessionRecord | null> {
    if (this.mode === 'postgres' && this.pool) {
      const result = await this.pool.query(
        `SELECT token_hash, created_at, last_seen_at, expires_at
         FROM owner_sessions
         WHERE token_hash = $1 AND expires_at > NOW()`,
        [tokenHash]
      );
      if (result.rowCount === 0) return null;
      const row = result.rows[0];
      return {
        tokenHash: row.token_hash,
        createdAt: new Date(row.created_at).toISOString(),
        lastSeenAt: new Date(row.last_seen_at).toISOString(),
        expiresAt: new Date(row.expires_at).toISOString(),
      };
    }

    const sessions = readJsonFile<SessionRecord[]>(this.sessionsFile, []);
    const found = sessions.find((s) => s.tokenHash === tokenHash);
    if (!found) return null;
    if (Date.parse(found.expiresAt) <= Date.now()) {
      await this.deleteSession(tokenHash);
      return null;
    }
    return found;
  }

  async deleteSession(tokenHash: string): Promise<void> {
    if (this.mode === 'postgres' && this.pool) {
      await this.pool.query('DELETE FROM owner_sessions WHERE token_hash = $1', [tokenHash]);
      return;
    }

    this.ensureLocalFiles();
    const sessions = readJsonFile<SessionRecord[]>(this.sessionsFile, []).filter(
      (s) => s.tokenHash !== tokenHash && Date.parse(s.expiresAt) > Date.now()
    );
    atomicWriteJson(this.sessionsFile, sessions);
  }

  async pruneExpiredSessions(): Promise<void> {
    if (this.mode === 'postgres' && this.pool) {
      await this.pool.query('DELETE FROM owner_sessions WHERE expires_at <= NOW()');
      return;
    }

    if (!fs.existsSync(this.sessionsFile)) return;
    const sessions = readJsonFile<SessionRecord[]>(this.sessionsFile, []).filter(
      (s) => Date.parse(s.expiresAt) > Date.now()
    );
    atomicWriteJson(this.sessionsFile, sessions);
  }

  // ---- Contact Messages ----

  async saveContactMessage(record: ContactMessageRecord): Promise<void> {
    if (this.mode === 'postgres' && this.pool) {
      await this.pool.query(
        `INSERT INTO contact_messages
          (id, name, masked_email, subject, encrypted_payload, salt, iv, auth_tag, checksum, delivered_via, security_protocol, created_at)
         VALUES
          ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
        [
          record.id,
          record.name,
          record.maskedEmail,
          record.subject,
          record.encryptedPayload,
          record.salt,
          record.iv,
          record.authTag,
          record.checksum,
          record.deliveredVia,
          record.securityProtocol,
          record.timestamp,
        ]
      );
      return;
    }

    this.ensureLocalFiles();
    const messages = readJsonFile<ContactMessageRecord[]>(this.messagesFile, []);
    messages.unshift(record);
    atomicWriteJson(this.messagesFile, messages.slice(0, 200));
  }

  async listContactMessages(limit = 100): Promise<ContactMessageRecord[]> {
    const safeLimit = Math.max(1, Math.min(200, Math.floor(limit)));

    if (this.mode === 'postgres' && this.pool) {
      const result = await this.pool.query(
        `SELECT id, name, masked_email, subject, encrypted_payload, salt, iv, auth_tag, checksum, delivered_via, security_protocol, created_at
         FROM contact_messages
         ORDER BY created_at DESC
         LIMIT $1`,
        [safeLimit]
      );
      return result.rows.map((row) => ({
        id: row.id,
        name: row.name,
        maskedEmail: row.masked_email,
        subject: row.subject,
        encryptedPayload: row.encrypted_payload,
        salt: row.salt,
        iv: row.iv,
        authTag: row.auth_tag,
        checksum: row.checksum,
        deliveredVia: row.delivered_via,
        securityProtocol: row.security_protocol,
        timestamp: new Date(row.created_at).toISOString(),
      }));
    }

    return readJsonFile<ContactMessageRecord[]>(this.messagesFile, []).slice(0, safeLimit);
  }

  async deleteContactMessage(id: string): Promise<boolean> {
    if (this.mode === 'postgres' && this.pool) {
      const result = await this.pool.query('DELETE FROM contact_messages WHERE id = $1', [id]);
      return (result.rowCount ?? 0) > 0;
    }

    this.ensureLocalFiles();
    const messages = readJsonFile<ContactMessageRecord[]>(this.messagesFile, []);
    const filtered = messages.filter((m) => m.id !== id);
    if (filtered.length === messages.length) return false;
    atomicWriteJson(this.messagesFile, filtered);
    return true;
  }

  // ---- Persistent Profile Asset ----

  async getProfileAsset(): Promise<ProfileAssetRecord | null> {
    if (this.mode === 'postgres' && this.pool) {
      const result = await this.pool.query(
        `SELECT asset_key, mime_type, byte_length, data_base64, updated_at
         FROM profile_assets
         WHERE asset_key = 'profile_photo'`
      );
      if (result.rowCount === 0) return null;
      const row = result.rows[0];
      return {
        assetKey: row.asset_key,
        mimeType: row.mime_type,
        byteLength: Number(row.byte_length),
        dataBase64: row.data_base64,
        updatedAt: new Date(row.updated_at).toISOString(),
      };
    }

    const legacy = readJsonFile<
      (Partial<ProfileAssetRecord> & { image?: string; updatedAt?: string }) | null
    >(this.profileFile, null);
    if (!legacy) return null;

    if (legacy.dataBase64 && legacy.mimeType && legacy.byteLength) {
      return {
        assetKey: 'profile_photo',
        mimeType: legacy.mimeType,
        byteLength: legacy.byteLength,
        dataBase64: legacy.dataBase64,
        updatedAt: legacy.updatedAt || new Date().toISOString(),
      };
    }

    // Backwards-compatibility read for pre-existing custom_profile.json format
    if (typeof legacy.image === 'string') {
      const match = legacy.image.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
      if (match) {
        return {
          assetKey: 'profile_photo',
          mimeType: match[1] as ProfileAssetRecord['mimeType'],
          byteLength: Buffer.from(match[2], 'base64').length,
          dataBase64: match[2],
          updatedAt: legacy.updatedAt || new Date().toISOString(),
        };
      }
    }

    return null;
  }

  async saveProfileAsset(
    mimeType: ProfileAssetRecord['mimeType'],
    dataBase64: string,
    byteLength: number
  ): Promise<ProfileAssetRecord> {
    const updatedAt = new Date().toISOString();
    const record: ProfileAssetRecord = {
      assetKey: 'profile_photo',
      mimeType,
      byteLength,
      dataBase64,
      updatedAt,
    };

    if (this.mode === 'postgres' && this.pool) {
      await this.pool.query(
        `INSERT INTO profile_assets (asset_key, mime_type, byte_length, data_base64, updated_at)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (asset_key)
         DO UPDATE SET mime_type = EXCLUDED.mime_type,
                       byte_length = EXCLUDED.byte_length,
                       data_base64 = EXCLUDED.data_base64,
                       updated_at = EXCLUDED.updated_at`,
        [record.assetKey, record.mimeType, record.byteLength, record.dataBase64, record.updatedAt]
      );
      return record;
    }

    this.ensureLocalFiles();
    atomicWriteJson(this.profileFile, record);
    return record;
  }

  async deleteProfileAsset(): Promise<void> {
    if (this.mode === 'postgres' && this.pool) {
      await this.pool.query("DELETE FROM profile_assets WHERE asset_key = 'profile_photo'");
      return;
    }

    if (fs.existsSync(this.profileFile)) {
      fs.unlinkSync(this.profileFile);
    }
  }
}

export const storage = new PortfolioStorage();
