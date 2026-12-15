// Crea usuarios de prueba (por defecto 20) con perfil completo y foto, usando
// la misma API que la app: registro, subida al bucket y upsert del perfil.
// Uso: node scripts/seed-test-users.mjs [cantidad]
// Solo para proyectos de desarrollo/piloto. Borrado: ver README (sección "Usuarios de prueba").
import { readFileSync } from "node:fs";
import { deflateSync, crc32 } from "node:zlib";

const COUNT = Number(process.argv[2] ?? 20);
const PASSWORD = "RoomiesTest-2026!";
const EMAIL_PREFIX = "prueba.seed";
const DOMAIN = "ugr.es";

const env = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split("\n")
    .filter((l) => l.includes("=") && !l.startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    }),
);
const BASE = env.NEXT_PUBLIC_SUPABASE_URL.replace(/\/$/, "");
const ANON = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!BASE || !ANON)
  throw new Error("Faltan variables de Supabase en .env.local");

// Generador pseudoaleatorio con semilla: los mismos usuarios en cada ejecución.
let seed = 20261214;
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const weighted = (pairs) => {
  const r = rnd();
  let acc = 0;
  for (const [value, w] of pairs) {
    acc += w;
    if (r < acc) return value;
  }
  return pairs[pairs.length - 1][0];
};
const between = (min, max) => min + Math.floor(rnd() * (max - min + 1));

const NAMES = [
  "Lucía",
  "Mateo",
  "Sara",
  "Hugo",
  "Julia",
  "Pablo",
  "Carmen",
  "Álvaro",
  "Noa",
  "Diego",
  "Marta",
  "Iván",
  "Paula",
  "Raúl",
  "Elena",
  "Sergio",
  "Irene",
  "Adrián",
  "Claudia",
  "Óscar",
];
const ZONES = [
  "centro",
  "albaicin",
  "realejo",
  "zaidin",
  "chana",
  "ronda",
  "cartuja",
  "otra",
];
const INTERESTS = [
  "musica",
  "deporte",
  "cocina",
  "cine",
  "videojuegos",
  "lectura",
  "viajes",
  "arte",
  "fiesta",
  "naturaleza",
];
const DEALBREAKERS = [
  "fumar_dentro",
  "mascotas",
  "fiestas_entre_semana",
  "visitas_frecuentes",
  "ruido_nocturno",
];

function makeProfile(i) {
  const budgetMin = between(200, 450);
  const budgetMax = budgetMin + between(50, 300);
  const interests = [...INTERESTS]
    .sort(() => rnd() - 0.5)
    .slice(0, between(2, 6));
  const dealbreakers = [...DEALBREAKERS]
    .sort(() => rnd() - 0.5)
    .slice(0, between(0, 2));
  const moveDay = between(1, 28);
  const moveMonth = pick(["01", "02", "03"]);
  return {
    full_name: NAMES[i % NAMES.length] + (i >= NAMES.length ? ` ${i}` : ""),
    budget_min: budgetMin,
    budget_max: budgetMax,
    zone: pick(ZONES),
    move_in_date: `2027-${moveMonth}-${String(moveDay).padStart(2, "0")}`,
    schedule: weighted([
      ["early", 0.35],
      ["night", 0.3],
      ["flexible", 0.35],
    ]),
    tidiness: between(1, 5),
    smoking: weighted([
      ["no", 0.6],
      ["outside", 0.25],
      ["yes", 0.15],
    ]),
    social_style: weighted([
      ["quiet", 0.35],
      ["mixed", 0.4],
      ["social", 0.25],
    ]),
    pets: weighted([
      ["no", 0.4],
      ["ok", 0.4],
      ["have", 0.2],
    ]),
    interests,
    dealbreakers,
    onboarding_completed_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

// PNG degradado de 256x256 generado sin dependencias.
function makePng(hueA, hueB) {
  const w = 256,
    h = 256;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  const hsl = (hh) => {
    const c = 0.6,
      x = c * (1 - Math.abs(((hh / 60) % 2) - 1)),
      m = 0.2;
    const [r, g, b] =
      hh < 60
        ? [c, x, 0]
        : hh < 120
          ? [x, c, 0]
          : hh < 180
            ? [0, c, x]
            : hh < 240
              ? [0, x, c]
              : hh < 300
                ? [x, 0, c]
                : [c, 0, x];
    return [r + m, g + m, b + m].map((v) => Math.round(v * 255));
  };
  for (let y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0;
    for (let x = 0; x < w; x++) {
      const t = (x + y) / (w + h);
      const a = hsl(hueA),
        b = hsl(hueB);
      const o = y * (w * 3 + 1) + 1 + x * 3;
      raw[o] = Math.round(a[0] * (1 - t) + b[0] * t);
      raw[o + 1] = Math.round(a[1] * (1 - t) + b[1] * t);
      raw[o + 2] = Math.round(a[2] * (1 - t) + b[2] * t);
    }
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(td) >>> 0);
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

async function signUp(email, fullName) {
  const r = await fetch(`${BASE}/auth/v1/signup`, {
    method: "POST",
    headers: { apikey: ANON, "Content-Type": "application/json" },
    body: JSON.stringify({
      email,
      password: PASSWORD,
      data: { full_name: fullName },
    }),
  });
  const j = await r.json();
  if (r.ok && j.access_token) return { token: j.access_token, id: j.user.id };
  // Si la cuenta ya existe, entramos con la contraseña de prueba.
  const s = await fetch(`${BASE}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: ANON, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: PASSWORD }),
  });
  const sj = await s.json();
  if (!s.ok || !sj.access_token)
    throw new Error(
      `${email}: ${j.msg ?? j.error_code} / ${sj.msg ?? sj.error_code}`,
    );
  return { token: sj.access_token, id: sj.user.id };
}

const auth = (token) => ({ apikey: ANON, Authorization: `Bearer ${token}` });

const created = [];
for (let i = 0; i < COUNT; i++) {
  const n = String(i + 1).padStart(2, "0");
  const email = `${EMAIL_PREFIX}${n}@${DOMAIN}`;
  const profile = makeProfile(i);
  const { token, id } = await signUp(email, profile.full_name);

  const photoPath = `${id}/seed-avatar.png`;
  const png = makePng(between(0, 359), between(0, 359));
  const up = await fetch(
    `${BASE}/storage/v1/object/profile-photos/${photoPath}`,
    {
      method: "POST",
      headers: {
        ...auth(token),
        "Content-Type": "image/png",
        "x-upsert": "true",
      },
      body: png,
    },
  );
  if (!up.ok) throw new Error(`${email}: foto ${up.status} ${await up.text()}`);

  const row = await fetch(`${BASE}/rest/v1/profiles?on_conflict=id`, {
    method: "POST",
    headers: {
      ...auth(token),
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: JSON.stringify({ id, ...profile, photo_path: photoPath }),
  });
  if (!row.ok)
    throw new Error(`${email}: perfil ${row.status} ${await row.text()}`);

  created.push({
    email,
    name: profile.full_name,
    zone: profile.zone,
    schedule: profile.schedule,
  });
  console.log(`✓ ${email} · ${profile.full_name} · ${profile.zone}`);
}
console.log(
  `\nListo: ${created.length} usuarios de prueba. Contraseña: ${PASSWORD}`,
);
