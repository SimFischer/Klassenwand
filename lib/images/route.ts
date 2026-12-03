import { body, json, safe, sameOrigin } from "@/lib/api";
import { validHostKey } from "@/lib/auth";
import { demand } from "@/lib/errors";
import {
  findActivity,
  findQuizImage,
  saveQuizImage,
} from "@/lib/db/repository";
import { parseImage } from "@/lib/quiz/image";
type Context = { params: Promise<{ id: string; question: string }> };

function index(value: string) {
  const n = Number(value);
  demand(Number.isInteger(n) && n >= 0 && n < 30, 404, "Bild nicht gefunden.");
  return n;
}

/** Bild-Endpunkte für Quiz (q) und Bewertungs-Umfrage (u). */
export function imageHandlers(kind: "q" | "u") {
  return {
    GET: (r: Request, c: Context) => get(kind, r, c),
    PUT: (r: Request, c: Context) => put(kind, r, c),
  };
}

/** Bild eines Eintrags. Erst sichtbar, sobald er an der Reihe ist. */
async function get(kind: "q" | "u", _request: Request, ctx: Context) {
  return safe(async () => {
    const { id, question } = await ctx.params;
    const n = index(question);
    const data = (await findActivity(id, kind)).data;
    const open =
      kind === "q"
        ? data.quiz && data.quiz.phase !== "lobby" && n <= data.quiz.current
        : data.rating && n <= data.rating.current;
    demand(open, 404, "Bild noch nicht freigegeben.");
    const image = await findQuizImage(id, n);
    return new Response(Buffer.from(image.data, "base64"), {
      headers: {
        "Content-Type": image.mime,
        "Cache-Control": "private, max-age=604800, immutable",
        "Content-Disposition": "inline",
      },
    });
  });
}

/** Upload durch die Lehrkraft direkt nach dem Erstellen des Quiz. */
async function put(kind: "q" | "u", request: Request, ctx: Context) {
  return safe(async () => {
    sameOrigin(request);
    const { id, question } = await ctx.params;
    const n = index(question);
    const { mime, data } = parseImage(await body(request, 700_000));
    await saveQuizImage(id, kind, n, mime, data, (row) =>
      demand(
        validHostKey(request.headers.get("x-host-key"), row.hostHash),
        403,
        "Nur die Lehrkraft darf Bilder hochladen.",
      ),
    );
    return json({ ok: true });
  });
}
