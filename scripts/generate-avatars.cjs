// Draws the cartoon avatars innovators choose from: public/avatars/innovators/NN.svg
// Run with: node scripts/generate-avatars.cjs
// The number of avatars must match INNOVATOR_AVATAR_COUNT in src/types/avatars.ts.
const fs = require('fs');
const path = require('path');

const SKIN = {
  light: '#FADCC4',
  fair: '#F1C59B',
  tan: '#DCA772',
  brown: '#B97A4A',
  deep: '#8A5534',
};

// face: [skin, hair style, hair colour, shirt, background, extras]
const AVATARS = [
  ['fair', 'short', '#2B1A10', '#3B82F6', '#DBEAFE', {}],
  ['brown', 'long', '#1C1410', '#EC4899', '#FCE7F3', {}],
  ['light', 'spiky', '#E2B84F', '#10B981', '#D1FAE5', {}],
  ['tan', 'bun', '#3A2314', '#F59E0B', '#FEF3C7', { glasses: true }],
  ['deep', 'curly', '#141010', '#8B5CF6', '#EDE9FE', {}],
  ['fair', 'scarf', '#0F766E', '#0F766E', '#CCFBF1', {}],
  ['light', 'bob', '#B4532A', '#EF4444', '#FEE2E2', { freckles: true }],
  ['brown', 'side', '#2B1A10', '#0EA5E9', '#E0F2FE', { glasses: true }],
  ['tan', 'long', '#6B3E1E', '#14B8A6', '#CCFBF1', { grin: true }],
  ['deep', 'short', '#141010', '#F97316', '#FFEDD5', { grin: true }],
  ['fair', 'curly', '#7A4A24', '#6366F1', '#E0E7FF', { glasses: true }],
  ['light', 'bun', '#E2B84F', '#84CC16', '#ECFCCB', {}],
  ['brown', 'scarf', '#7C3AED', '#7C3AED', '#EDE9FE', { grin: true }],
  ['tan', 'spiky', '#1C1410', '#E11D48', '#FFE4E6', {}],
  ['deep', 'bob', '#2B1A10', '#06B6D4', '#CFFAFE', { glasses: true }],
  ['fair', 'side', '#B4532A', '#475569', '#E2E8F0', { freckles: true, grin: true }],
];

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const c = (s) => Math.max(0, Math.min(255, ((n >> s) & 255) + amt));
  return '#' + [16, 8, 0].map((s) => c(s).toString(16).padStart(2, '0')).join('');
}

// Hair behind the head (long styles, scarf)
function hairBack(style, color) {
  switch (style) {
    case 'long':
      return `<path d="M33 58 C31 32 46 24 60 24 C75 24 89 32 87 58 L90 100 C78 106 42 106 30 100 Z" fill="${color}"/>`;
    case 'bob':
      return `<path d="M33 60 C31 33 46 25 60 25 C74 25 89 33 87 60 L88 84 C80 88 40 88 32 84 Z" fill="${color}"/>`;
    case 'scarf':
      return `<ellipse cx="60" cy="60" rx="32" ry="35" fill="${color}"/>
  <path d="M28 66 C26 98 40 108 60 108 C80 108 94 98 92 66 Z" fill="${color}"/>`;
    case 'bun':
      return `<circle cx="60" cy="22" r="11" fill="${color}"/>`;
    default:
      return '';
  }
}

// Hair over the forehead
function hairFront(style, color) {
  const dark = shade(color, -18);
  switch (style) {
    case 'short':
      return `<path d="M36 58 C33 35 47 28 60 28 C74 28 87 35 84 58 C80 46 71 41 60 42 C49 41 40 46 36 58 Z" fill="${color}"/>`;
    case 'long':
      return `<path d="M36 60 C33 34 47 28 60 28 C74 28 87 34 84 60 C78 48 72 42 64 40 C58 46 46 50 36 60 Z" fill="${color}"/>`;
    case 'spiky':
      return `<path d="M35 58 L34 40 L42 44 L44 30 L52 38 L58 26 L64 37 L72 29 L75 41 L84 38 L85 58 C79 47 71 43 60 43 C49 43 41 47 35 58 Z" fill="${color}"/>`;
    case 'bun':
      return `<path d="M36 58 C34 37 47 30 60 30 C73 30 86 37 84 58 C78 47 70 42 60 42 C50 42 42 47 36 58 Z" fill="${color}"/>
  <path d="M52 22 Q60 28 68 22" stroke="${dark}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    case 'curly':
      return [
        [38, 50, 8], [42, 39, 9], [52, 32, 9], [63, 30, 9], [74, 34, 9], [81, 44, 8], [84, 54, 6], [36, 58, 6],
      ]
        .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`)
        .join('\n  ');
    case 'bob':
      return `<path d="M35 60 C33 34 47 28 60 28 C73 28 87 34 85 60 C80 50 70 44 60 44 C50 44 40 50 35 60 Z" fill="${color}"/>
  <path d="M42 46 Q60 40 78 46" stroke="${dark}" stroke-width="2" fill="none" opacity="0.5"/>`;
    case 'side':
      return `<path d="M36 60 C32 34 48 27 62 28 C77 29 88 38 84 58 C80 48 74 44 66 43 C56 44 48 52 36 60 Z" fill="${color}"/>`;
    case 'scarf':
      return `<path d="M36 56 C37 36 48 30 60 30 C72 30 83 36 84 56 C77 45 69 41 60 41 C51 41 43 45 36 56 Z" fill="${dark}"/>`;
    default:
      return '';
  }
}

function avatar([skinKey, style, hair, shirt, bg, extras]) {
  const skin = SKIN[skinKey];
  const skinDark = shade(skin, -28);
  const ink = '#2A1E18';
  const mouth = extras.grin
    ? `<path d="M51 72 Q60 83 69 72 Z" fill="${ink}"/>
  <path d="M54 76 Q60 80 66 76" stroke="#F87171" stroke-width="3" fill="none" stroke-linecap="round"/>`
    : `<path d="M52 73 Q60 80 68 73" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  const glasses = extras.glasses
    ? `<g stroke="${ink}" stroke-width="2.5" fill="#FFFFFF" fill-opacity="0.25">
    <circle cx="51" cy="62" r="7"/><circle cx="69" cy="62" r="7"/>
  </g>
  <path d="M58 62 H62" stroke="${ink}" stroke-width="2.5"/>`
    : '';
  const freckles = extras.freckles
    ? `<g fill="${skinDark}">${[[44, 69], [47, 72], [42, 72], [76, 69], [73, 72], [78, 72]]
        .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.1"/>`)
        .join('')}</g>`
    : '';
  const ears = style === 'scarf' ? '' : `<circle cx="37" cy="63" r="5" fill="${skin}"/><circle cx="83" cy="63" r="5" fill="${skin}"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" fill="none">
  <rect width="120" height="120" fill="${bg}"/>
  ${hairBack(style, hair)}
  <path d="M20 120 C20 100 36 91 60 91 C84 91 100 100 100 120 Z" fill="${shirt}"/>
  <path d="M50 91 Q60 101 70 91" fill="${shade(shirt, -30)}"/>
  <rect x="53" y="78" width="14" height="15" rx="6" fill="${skinDark}"/>
  ${ears}
  <ellipse cx="60" cy="60" rx="23" ry="26" fill="${skin}"/>
  ${hairFront(style, hair)}
  <path d="M46 54 Q51 51 56 54 M64 54 Q69 51 74 54" stroke="${ink}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <circle cx="51" cy="62" r="3.2" fill="${ink}"/><circle cx="69" cy="62" r="3.2" fill="${ink}"/>
  <circle cx="52.2" cy="60.8" r="1.1" fill="#FFFFFF"/><circle cx="70.2" cy="60.8" r="1.1" fill="#FFFFFF"/>
  <circle cx="45" cy="71" r="3.6" fill="#F472B6" opacity="0.3"/><circle cx="75" cy="71" r="3.6" fill="#F472B6" opacity="0.3"/>
  ${freckles}
  ${glasses}
  ${mouth}
</svg>
`;
}

const outDir = path.join(__dirname, '..', 'public', 'avatars', 'innovators');
fs.mkdirSync(outDir, { recursive: true });
AVATARS.forEach((a, i) => {
  fs.writeFileSync(path.join(outDir, `${String(i + 1).padStart(2, '0')}.svg`), avatar(a));
});
console.log(`Wrote ${AVATARS.length} avatars to ${path.relative(process.cwd(), outDir)}`);
