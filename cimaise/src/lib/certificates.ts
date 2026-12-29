import "server-only";
import { q } from "./db";

export type Certificate = { id: number; code: string; artist: string; title: string; technique: string; size: string; year: string; edition: string; signature: string; owner: string; place: string; issued: string; revoked: boolean };
const COLS = "id, code, artist, title, technique, size, year, edition, signature, owner, place, to_char(issued, 'YYYY-MM-DD') as issued, revoked_at is not null as revoked";

export const getCertificates = (userId: string) => q<Certificate>(`select ${COLS} from certificates where user_id = $1 order by id desc`, [userId]);
export const getCertificate = async (userId: string, id: number) =>
  Number.isInteger(id) && id > 0 && id < 2147483648 ? (await q<Certificate & { image: Buffer | null }>(`select ${COLS}, image from certificates where user_id = $1 and id = $2`, [userId, id]))[0] : undefined;

/** Pour la page publique : sans le nom de l'acquéreur, et sans image si le site est suspendu. */
export const findCertificate = async (code: string) =>
  (await q<Omit<Certificate, "owner"> & { has_image: boolean }>(
    `select ${COLS.replace(" owner,", "")}, image is not null and not exists (select 1 from sites s where s.user_id = c.user_id and s.suspended) as has_image from certificates c where code = $1`, [code]))[0];

/** Accepte un code saisi sans tirets ou en minuscules. */
export const readCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/(.{4})(?=.)/g, "$1-").slice(0, 14);
