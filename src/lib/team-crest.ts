import "server-only";

import { administrator } from "./access";
import { database } from "./db";

const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

export async function readCrest(file: File) {
  if (file.size < 12 || file.size > 524288) return null;
  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.subarray(0, 8).equals(png) && bytes.toString("ascii", 12, 16) === "IHDR" &&
      bytes.toString("ascii", bytes.length - 8, bytes.length - 4) === "IEND") {
    return { type: "image/png", bytes };
  }
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255 &&
      bytes.at(-2) === 255 && bytes.at(-1) === 217) {
    return { type: "image/jpeg", bytes };
  }
  return null;
}

export async function opponentCrest(headers: Headers, id: string) {
  if (!await administrator(headers) || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) return null;
  const { rows } = await database().query<{ image_type: string; image_data: Buffer }>(
    "SELECT image_type, image_data FROM club_opponent_crest WHERE opponent_id = $1", [id],
  );
  return rows[0] ?? null;
}
