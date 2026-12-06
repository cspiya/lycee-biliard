function makeTable(L, W, diameter, m, cornerMouth, sideMouth, noseHeight) {
  const R = diameter / 2;
  const cornerInset = cornerMouth / Math.SQRT2;

  // The mouth joins the two cushion noses. The well extends only behind it.
  const pockets = [0, W].flatMap(y => {
    const inwardY = y === 0 ? 1 : -1;
    const name = y === 0 ? 'bottom' : 'top';
    return [0, L / 2, L].map(x => {
      const side = x === L / 2;
      const inwardX = x === 0 ? 1 : -1;
      const a = side ? { x: x - sideMouth / 2, y } : { x: x + inwardX * cornerInset, y };
      const b = side ? { x: x + sideMouth / 2, y } : { x, y: y + inwardY * cornerInset };
      const midpoint = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      return {
        x, y: side ? y - inwardY * R / 2 : y,
        rc: (side ? sideMouth : cornerMouth) / 2, // nominal mouth half-width
        name: name + (side ? '-middle' : x === 0 ? '-left' : '-right'),
        mouth: { a, b, midpoint, width: side ? sideMouth : cornerMouth,
          outward: side ? { x: 0, y: -inwardY } : { x: -inwardX / Math.SQRT2, y: -inwardY / Math.SQRT2 } },
      };
    });
  });

  const rails = [
    { axis: 'x', edge: 0, outward: -1, name: 'left', spans: [[cornerInset, W - cornerInset]] },
    { axis: 'x', edge: L, outward: 1, name: 'right', spans: [[cornerInset, W - cornerInset]] },
    ...[0, W].map(edge => ({
      axis: 'y', edge, outward: edge === 0 ? -1 : 1, name: edge === 0 ? 'bottom' : 'top',
      spans: [[cornerInset, L / 2 - sideMouth / 2], [L / 2 + sideMouth / 2, L - cornerInset]],
    })),
  ].map(rail => ({ ...rail, line: rail.edge - rail.outward * R, along: rail.axis === 'x' ? 'y' : 'x' }));

  return { L, W, R, m, cornerMouth, sideMouth, noseHeight, mu: .015, g: 9.81, e: .9, ballRestitution: 1, pockets, rails };
}

const inch = .0254;

// WPA equipment specifications: https://wpapool.com/wp-content/uploads/2024/01/RECOMMENDED-EQUIPMENT-SPECIFICATIONS.pdf
// Pool uses the midpoint of the WPA mouth ranges, nominal nose height, and
// 170 g balls (approximately 6 oz). The 7 ft bar-box footprint is 78 x 39 in.
function pool(length, width) {
  const diameter = 2.25 * inch;
  return makeTable(length * inch, width * inch, diameter, .170,
    4.5625 * inch, 5.0625 * inch, .635 * diameter);
}

// WPBSA rulebook: https://www.wpbsa.com/rules/
// WPBSA specifies playing dimensions and ball diameter, and refers to templates
// for pockets. Mouths (86/105 mm), mass (142 g), and nose height (37 mm)
// are nominal modelling values for this simulator. For the ball mass, see
// https://thesnookershop.com.au/products/aramith-cue-ball-2-1-16-tournament-champion
export const tables = {
  'pool-7': { ...pool(78, 39), label: 'Pool 7 ft' },
  'pool-8': { ...pool(88, 44), label: 'Pool 8 ft' },
  'pool-9': { ...pool(100, 50), label: 'Pool 9 ft' },
  'snooker-12': { ...makeTable(3.569, 1.778, .0525, .142, .086, .105, .037), label: 'Snooker 12 ft' },
};

export const TABLE = tables['pool-9'];
