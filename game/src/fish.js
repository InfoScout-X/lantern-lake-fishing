// Drawing a fish so it looks like its species: body shape from the config,
// then stripes, spots, scales, koi patches, whiskers or a moonlit glow.

function bodyPath(ctx, len, shape) {
  const h = shape === 'deep' ? len * 0.42 : shape === 'long' ? len * 0.2 : len * 0.3;
  ctx.beginPath();
  ctx.moveTo(-len / 2, 0); // nose
  ctx.quadraticCurveTo(-len * 0.18, -h * 0.72, len * 0.22, -h * 0.42);
  ctx.quadraticCurveTo(len * 0.42, -h * 0.2, len / 2, 0); // tail joint
  ctx.quadraticCurveTo(len * 0.42, h * 0.2, len * 0.22, h * 0.42);
  ctx.quadraticCurveTo(-len * 0.18, h * 0.72, -len / 2, 0);
  ctx.closePath();
  return h;
}

export function drawFish(ctx, species, x, y, len, dir = 1, opts = {}) {
  const { silhouette = false, alpha = 1, flop = 0 } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(flop);
  ctx.globalAlpha = alpha;

  if (species.pattern === 'glow' && !silhouette) {
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, len * 0.85);
    glow.addColorStop(0, 'rgba(190,210,255,0.55)');
    glow.addColorStop(1, 'rgba(190,210,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-len, -len * 0.7, len * 2, len * 1.4);
  }

  const body = silhouette ? 'rgba(16,38,52,0.85)' : species.body;
  const fin = silhouette ? 'rgba(16,38,52,0.85)' : species.fin;

  // Tail and dorsal fin first, behind the body.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.42, 0);
  ctx.quadraticCurveTo(len * 0.64, -len * 0.24, len * 0.7, -len * 0.27);
  ctx.quadraticCurveTo(len * 0.6, 0, len * 0.7, len * 0.27);
  ctx.quadraticCurveTo(len * 0.64, len * 0.24, len * 0.42, 0);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-len * 0.02, -len * 0.15);
  ctx.quadraticCurveTo(len * 0.16, -len * 0.3, len * 0.32, -len * 0.13);
  ctx.quadraticCurveTo(len * 0.12, -len * 0.09, -len * 0.02, -len * 0.15);
  ctx.fill();

  const h = bodyPath(ctx, len, species.shape);
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, body);
  grad.addColorStop(0.72, silhouette ? body : species.belly);
  grad.addColorStop(1, silhouette ? body : species.belly);
  ctx.fillStyle = grad;
  ctx.fill();

  if (!silhouette) {
    ctx.save();
    bodyPath(ctx, len, species.shape);
    ctx.clip();
    if (species.pattern === 'stripes') {
      ctx.fillStyle = 'rgba(38,58,30,0.55)';
      for (let i = 0; i < 5; i += 1) {
        const sx = -len * 0.28 + i * len * 0.16;
        ctx.beginPath();
        ctx.moveTo(sx, -h * 0.6);
        ctx.quadraticCurveTo(sx + len * 0.07, 0, sx, h * 0.6);
        ctx.lineTo(sx + len * 0.055, h * 0.6);
        ctx.quadraticCurveTo(sx + len * 0.12, 0, sx + len * 0.055, -h * 0.6);
        ctx.fill();
      }
    } else if (species.pattern === 'spots') {
      ctx.fillStyle = 'rgba(30,34,30,0.5)';
      const spots = [[-0.3, -0.12], [-0.12, 0.1], [0.02, -0.18], [0.16, 0.06], [0.3, -0.08], [-0.2, 0.18], [0.08, 0.2]];
      for (const [fx, fy] of spots) {
        ctx.beginPath();
        ctx.arc(fx * len, fy * len, len * 0.035, 0, Math.PI * 2);
        ctx.fill();
      }
      if (species.id === 'trout') {
        ctx.fillStyle = 'rgba(217,95,51,0.75)';
        ctx.fillRect(-len * 0.5, -len * 0.028, len, len * 0.056);
      }
    } else if (species.pattern === 'scales') {
      ctx.strokeStyle = 'rgba(90,52,24,0.4)';
      ctx.lineWidth = Math.max(1, len * 0.012);
      for (let row = -2; row <= 2; row += 1) {
        for (let col = 0; col < 6; col += 1) {
          ctx.beginPath();
          ctx.arc(-len * 0.32 + col * len * 0.13 + (row % 2) * len * 0.06, row * h * 0.2, len * 0.075, 0.15 * Math.PI, 0.85 * Math.PI);
          ctx.stroke();
        }
      }
    } else if (species.pattern === 'patches') {
      ctx.fillStyle = species.fin;
      const patches = [[-0.26, -0.1, 0.16], [0.02, 0.12, 0.2], [0.28, -0.06, 0.13]];
      for (const [fx, fy, fr] of patches) {
        ctx.beginPath();
        ctx.ellipse(fx * len, fy * len, fr * len, fr * len * 0.62, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (species.pattern === 'glow') {
      ctx.fillStyle = 'rgba(150,175,230,0.65)';
      ctx.beginPath();
      ctx.ellipse(len * 0.05, -h * 0.12, len * 0.3, h * 0.22, -0.15, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Gill, pectoral fin, eye, mouth.
    ctx.strokeStyle = 'rgba(20,30,34,0.45)';
    ctx.lineWidth = Math.max(1, len * 0.014);
    ctx.beginPath();
    ctx.arc(-len * 0.24, 0, h * 0.42, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = fin;
    ctx.beginPath();
    ctx.moveTo(-len * 0.16, h * 0.12);
    ctx.quadraticCurveTo(-len * 0.02, h * 0.52, len * 0.1, h * 0.4);
    ctx.quadraticCurveTo(-len * 0.04, h * 0.1, -len * 0.16, h * 0.12);
    ctx.fill();
    ctx.fillStyle = '#17242c';
    ctx.beginPath();
    ctx.arc(-len * 0.36, -h * 0.14, Math.max(1.6, len * 0.032), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(-len * 0.37, -h * 0.18, Math.max(0.8, len * 0.012), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,30,34,0.6)';
    ctx.beginPath();
    ctx.moveTo(-len * 0.5, len * 0.02);
    ctx.quadraticCurveTo(-len * 0.44, len * 0.05, -len * 0.38, len * 0.03);
    ctx.stroke();
    if (species.teeth) {
      ctx.fillStyle = '#f4f1e2';
      for (let i = 0; i < 4; i += 1) {
        const tx = -len * 0.49 + i * len * 0.035;
        ctx.beginPath();
        ctx.moveTo(tx, len * 0.03);
        ctx.lineTo(tx + len * 0.014, len * 0.075);
        ctx.lineTo(tx + len * 0.028, len * 0.03);
        ctx.fill();
      }
    }
    if (species.whiskers) {
      ctx.strokeStyle = 'rgba(30,32,28,0.8)';
      ctx.lineWidth = Math.max(1, len * 0.012);
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(-len * 0.48, side * len * 0.03);
        ctx.quadraticCurveTo(-len * 0.66, side * len * 0.1, -len * 0.78, side * len * 0.2);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

// A cruising shadow under the surface: shape only, darker than the water.
export function drawFishShadow(ctx, species, x, y, len, dir, time) {
  const sway = Math.sin(time * 2.2 + x * 0.02) * 0.06;
  drawFish(ctx, species, x, y, len, dir, { silhouette: true, alpha: 0.5, flop: sway });
}
