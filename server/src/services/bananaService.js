import crypto from 'node:crypto';

const BANANA_API_URL = 'https://marcconrad.com/uob/banana/api.php?out=json';

let lastRemoteHealth = {
  online: true,
  checkedAt: null,
  error: null
};

export function getBananaApiStatus() {
  return { ...lastRemoteHealth };
}

function randomInt(min, max) {
  return crypto.randomInt(min, max + 1);
}

/**
 * Generates a fault-tolerant, mathematically valid Shiva Cartoon SVG puzzle
 * whose unknown Cosmic Banana value is guaranteed to be a single digit (0-9).
 */
export function generateProceduralShivaSvgPuzzle() {
  const solution = randomInt(0, 9);
  const trishul = randomInt(2, 8);
  const moon = randomInt(1, 9);
  const template = randomInt(0, 2);

  let row1;
  let row2;
  let row3;

  if (template === 0) {
    row1 = `🔱 + 🔱 = ${trishul * 2}`;
    row2 = `🔱 + 🌙 = ${trishul + moon}`;
    row3 = `🌙 + 🍌 = ${moon + solution}`;
  } else if (template === 1) {
    const damaru = randomInt(1, 6);
    row1 = `🥁 + 🥁 + 🥁 = ${damaru * 3}`;
    row2 = `🥁 × 🔱 = ${damaru * trishul}`;
    row3 = `🔱 + 🍌 = ${trishul + solution}`;
  } else {
    row1 = `🌙 + 🌙 = ${moon * 2}`;
    row2 = `🔱 - 🌙 = ${trishul - moon}`;
    row3 = `🔱 + 🌙 + 🍌 = ${trishul + moon + solution}`;
  }

  const puzzleId = `shiva-svg-${crypto.randomUUID()}`;
  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="640" height="360">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#130f33" />
      <stop offset="55%" stop-color="#221754" />
      <stop offset="100%" stop-color="#0e1b3d" />
    </linearGradient>
    <radialGradient id="aura" cx="50%" cy="22%" r="60%">
      <stop offset="0%" stop-color="#f59e0b" stop-opacity="0.32" />
      <stop offset="60%" stop-color="#38bdf8" stop-opacity="0.12" />
      <stop offset="100%" stop-color="#130f33" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="card" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#1e1b4b" stop-opacity="0.92" />
      <stop offset="100%" stop-color="#312e81" stop-opacity="0.85" />
    </linearGradient>
  </defs>

  <rect width="640" height="360" rx="22" fill="url(#bg)" />
  <rect width="640" height="360" rx="22" fill="url(#aura)" />

  <!-- Cosmic stars -->
  <circle cx="56" cy="48" r="2.2" fill="#fde68a" opacity="0.85" />
  <circle cx="114" cy="86" r="1.5" fill="#7dd3fc" opacity="0.7" />
  <circle cx="578" cy="54" r="2.5" fill="#fde68a" opacity="0.9" />
  <circle cx="520" cy="96" r="1.8" fill="#c084fc" opacity="0.8" />
  <circle cx="88" cy="306" r="1.8" fill="#7dd3fc" opacity="0.75" />
  <circle cx="564" cy="308" r="2.2" fill="#f9a8d4" opacity="0.75" />

  <!-- Header badge -->
  <rect x="145" y="20" width="350" height="34" rx="17" fill="#0f172a" stroke="#f59e0b" stroke-width="1.5" opacity="0.9" />
  <text x="320" y="42" text-anchor="middle" fill="#fde68a" font-family="Segoe UI, Arial, sans-serif" font-size="14" font-weight="700" letter-spacing="1.2">
    SHIVA COSMIC FALLBACK PUZZLE
  </text>

  <!-- Equation Card -->
  <rect x="64" y="72" width="512" height="214" rx="18" fill="url(#card)" stroke="#6366f1" stroke-width="2" />

  <text x="320" y="128" text-anchor="middle" fill="#f8fafc" font-family="Segoe UI Emoji, Segoe UI, Arial, sans-serif" font-size="34" font-weight="700">
    ${row1}
  </text>
  <line x1="120" y1="148" x2="520" y2="148" stroke="#4f46e5" stroke-opacity="0.45" stroke-width="1.5" />

  <text x="320" y="194" text-anchor="middle" fill="#f8fafc" font-family="Segoe UI Emoji, Segoe UI, Arial, sans-serif" font-size="34" font-weight="700">
    ${row2}
  </text>
  <line x1="120" y1="214" x2="520" y2="214" stroke="#4f46e5" stroke-opacity="0.45" stroke-width="1.5" />

  <text x="320" y="262" text-anchor="middle" fill="#fde047" font-family="Segoe UI Emoji, Segoe UI, Arial, sans-serif" font-size="36" font-weight="800">
    ${row3}
  </text>

  <!-- Prompt footer -->
  <rect x="200" y="302" width="240" height="38" rx="19" fill="#f59e0b" fill-opacity="0.18" stroke="#fbbf24" stroke-width="1.5" />
  <text x="320" y="327" text-anchor="middle" fill="#fef08a" font-family="Segoe UI Emoji, Segoe UI, Arial, sans-serif" font-size="18" font-weight="800">
    Find 🍌 = ? (0–9)
  </text>
</svg>`.trim();

  const encoded = Buffer.from(svg, 'utf8').toString('base64');
  return {
    puzzleId,
    imageUrl: `data:image/svg+xml;base64,${encoded}`,
    solution,
    source: 'shiva-svg-fallback'
  };
}

/**
 * Consumes Marc Conrad's Banana API over RESTful JSON with automatic
 * self-healing fallback to the procedural Shiva SVG generator.
 */
export async function fetchBananaPuzzle({ forceFallback = false } = {}) {
  if (forceFallback) {
    return generateProceduralShivaSvgPuzzle();
  }

  try {
    const response = await fetch(BANANA_API_URL, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(4000)
    });

    if (!response.ok) {
      throw new Error(`Banana API HTTP ${response.status}`);
    }

    const data = await response.json();
    const solution = Number(data?.solution);
    const questionUrl = typeof data?.question === 'string' ? data.question : '';

    if (!questionUrl || !Number.isInteger(solution) || solution < 0 || solution > 9) {
      throw new Error('Malformed Banana API payload');
    }

    lastRemoteHealth = {
      online: true,
      checkedAt: new Date().toISOString(),
      error: null
    };

    return {
      puzzleId: `banana-${crypto.randomUUID()}`,
      imageUrl: questionUrl,
      solution,
      source: 'banana-api'
    };
  } catch (err) {
    lastRemoteHealth = {
      online: false,
      checkedAt: new Date().toISOString(),
      error: err.message || 'Banana API unreachable'
    };
    return generateProceduralShivaSvgPuzzle();
  }
}
