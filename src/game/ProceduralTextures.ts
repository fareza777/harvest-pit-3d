import * as THREE from 'three';

export interface ProceduralTextureSet {
  terrainDetail: THREE.CanvasTexture;
  terrainBump: THREE.CanvasTexture;
  woodGrain: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  stoneBlock: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  brassMetal: THREE.CanvasTexture;
  fruitSkin: THREE.CanvasTexture;
  crystalFacet: THREE.CanvasTexture;
  berryBump: THREE.CanvasTexture;
  melonStripe: THREE.CanvasTexture;
  pitCoreVortex: THREE.CanvasTexture;
  conveyorBelt: THREE.CanvasTexture;
  softGlow: THREE.CanvasTexture;
  studTile: THREE.CanvasTexture;
  studBump: THREE.CanvasTexture;
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

/**
 * Generates ultra-crisp 512x512 Roblox Studio plastic stud tile + matching bump map
 * with molded bevel highlights, soft AO base shadow rings, and subtle tile sheen variation.
 */
function createRobloxStudPair(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const [c, ctx] = makeCanvas(512);
  const [b, bCtx] = makeCanvas(512);

  ctx.fillStyle = '#efefef';
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, 512, 512);

  const cells = 4;
  const step = 512 / cells;

  for (let row = 0; row < cells; row++) {
    for (let col = 0; col < cells; col++) {
      const x0 = col * step;
      const y0 = row * step;
      const cx = x0 + step * 0.5;
      const cy = y0 + step * 0.5;

      // Richer tactile stud cell tone so grass & bushes stay deeply saturated (not chalky!)
      const tileTone = (row + col) % 2 === 0 ? 228 : 216;
      ctx.fillStyle = `rgb(${tileTone},${tileTone},${tileTone})`;
      ctx.fillRect(x0 + 2, y0 + 2, step - 4, step - 4);

      // Subtle beveled seam between stud squares
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.13)';
      ctx.lineWidth = 3;
      ctx.strokeRect(x0 + 1.5, y0 + 1.5, step - 3, step - 3);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x0 + 4, y0 + step - 4);
      ctx.lineTo(x0 + 4, y0 + 4);
      ctx.lineTo(x0 + step - 4, y0 + 4);
      ctx.stroke();

      // Rich contact AO shadow under circular stud
      const ao = ctx.createRadialGradient(cx + 3, cy + 4, step * 0.16, cx + 3, cy + 4, step * 0.35);
      ao.addColorStop(0, 'rgba(0, 0, 0, 0.32)');
      ao.addColorStop(0.7, 'rgba(0, 0, 0, 0.16)');
      ao.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = ao;
      ctx.beginPath();
      ctx.arc(cx + 3, cy + 4, step * 0.35, 0, Math.PI * 2);
      ctx.fill();

      // Raised cylindrical stud wall & crisp sunlit top face
      const sg = ctx.createRadialGradient(cx - 8, cy - 8, 4, cx, cy, step * 0.27);
      sg.addColorStop(0, '#f2f2f2');
      sg.addColorStop(0.65, '#dfdfdf');
      sg.addColorStop(0.92, '#c2c2c2');
      sg.addColorStop(1, '#a8a8a8');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(cx, cy, step * 0.265, 0, Math.PI * 2);
      ctx.fill();

      // Molded inner bevel ring on top of stud
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, step * 0.22, Math.PI * 0.85, Math.PI * 1.95);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(0, 0, 0, 0.12)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, step * 0.22, -0.05, Math.PI * 0.85);
      ctx.stroke();

      // High-contrast bump map for real specular edge glints
      bCtx.fillStyle = '#383838';
      bCtx.strokeRect(x0 + 1, y0 + 1, step - 2, step - 2);
      const bg = bCtx.createRadialGradient(cx, cy, step * 0.18, cx, cy, step * 0.28);
      bg.addColorStop(0, '#ffffff');
      bg.addColorStop(0.84, '#f0f0f0');
      bg.addColorStop(1, '#707070');
      bCtx.fillStyle = bg;
      bCtx.beginPath();
      bCtx.arc(cx, cy, step * 0.28, 0, Math.PI * 2);
      bCtx.fill();
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;

  const bump = new THREE.CanvasTexture(b);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;

  return { map, bump };
}

export function createProceduralTextures(): ProceduralTextureSet {
  const studPair = createRobloxStudPair();

  // 1. Vibrant Studded Terrain Texture (clean molded studs across the orchard hills)
  const terrainDetail = studPair.map.clone();
  terrainDetail.needsUpdate = true;
  terrainDetail.wrapS = THREE.RepeatWrapping;
  terrainDetail.wrapT = THREE.RepeatWrapping;
  terrainDetail.repeat.set(22, 22);
  terrainDetail.anisotropy = 8;

  const terrainBump = studPair.bump.clone();
  terrainBump.needsUpdate = true;
  terrainBump.wrapS = THREE.RepeatWrapping;
  terrainBump.wrapT = THREE.RepeatWrapping;
  terrainBump.repeat.set(22, 22);

  // 2. Rich 512x512 Stylized Roblox Cedar Planks with Knots, Bevels & Rivets + Bump
  const [wCanvas, wCtx] = makeCanvas(512);
  const [wbCanvas, wbCtx] = makeCanvas(512);
  wCtx.fillStyle = '#b4743c';
  wCtx.fillRect(0, 0, 512, 512);
  wbCtx.fillStyle = '#909090';
  wbCtx.fillRect(0, 0, 512, 512);

  for (let p = 0; p < 4; p++) {
    const py = p * 128;
    const toneShift = p % 2 === 0 ? 12 : -8;
    const pg = wCtx.createLinearGradient(0, py, 0, py + 128);
    pg.addColorStop(0, `rgb(${198 + toneShift},${132 + toneShift * 0.7},${70 + toneShift * 0.5})`);
    pg.addColorStop(0.5, `rgb(${180 + toneShift},${116 + toneShift * 0.7},${58 + toneShift * 0.5})`);
    pg.addColorStop(1, `rgb(${156 + toneShift},${98 + toneShift * 0.7},${48 + toneShift * 0.5})`);
    wCtx.fillStyle = pg;
    wCtx.fillRect(0, py + 5, 512, 118);

    // Rich organic stylized grain waves
    for (let s = 0; s < 16; s++) {
      const sy = py + 10 + s * 7;
      wCtx.strokeStyle = s % 2 === 0 ? 'rgba(255,228,180,0.16)' : 'rgba(84,42,14,0.18)';
      wCtx.lineWidth = 2.5;
      wCtx.beginPath();
      wCtx.moveTo(0, sy);
      for (let x = 0; x <= 512; x += 64) {
        wCtx.lineTo(x, sy + Math.sin(x * 0.02 + s + p) * 2.5);
      }
      wCtx.stroke();
    }

    // Subtle brass wooden plank joint rivets
    const jointX = p % 2 === 0 ? 256 : 128;
    wCtx.fillStyle = 'rgba(66, 34, 12, 0.5)';
    wCtx.fillRect(jointX - 2, py + 5, 4, 118);
    for (const rx of [jointX - 18, jointX + 18]) {
      for (const ry of [py + 32, py + 96]) {
        wCtx.fillStyle = '#5c3618';
        wCtx.beginPath();
        wCtx.arc(rx, ry, 5, 0, Math.PI * 2);
        wCtx.fill();
        wCtx.fillStyle = '#d9a452';
        wCtx.beginPath();
        wCtx.arc(rx - 1, ry - 1, 3.2, 0, Math.PI * 2);
        wCtx.fill();
      }
    }

    // Deep plank seam & top lip highlight
    wCtx.fillStyle = 'rgba(54, 26, 8, 0.65)';
    wCtx.fillRect(0, py, 512, 5);
    wCtx.fillStyle = 'rgba(255, 232, 188, 0.34)';
    wCtx.fillRect(0, py + 5, 512, 3);

    wbCtx.fillStyle = '#181818';
    wbCtx.fillRect(0, py, 512, 6);
    wbCtx.fillRect(jointX - 2, py, 4, 128);
  }
  const woodGrain = new THREE.CanvasTexture(wCanvas);
  woodGrain.wrapS = THREE.RepeatWrapping;
  woodGrain.wrapT = THREE.RepeatWrapping;
  woodGrain.colorSpace = THREE.SRGBColorSpace;
  woodGrain.anisotropy = 8;

  const woodBump = new THREE.CanvasTexture(wbCanvas);
  woodBump.wrapS = THREE.RepeatWrapping;
  woodBump.wrapT = THREE.RepeatWrapping;

  // 3. Detailed 512x512 Roblox Beveled Stone Ashlar Bricks + Bump
  const [sCanvas, sCtx] = makeCanvas(512);
  const [sbCanvas, sbCtx] = makeCanvas(512);
  sCtx.fillStyle = '#595550';
  sCtx.fillRect(0, 0, 512, 512);
  sbCtx.fillStyle = '#1d1d1d';
  sbCtx.fillRect(0, 0, 512, 512);

  const rows = 4;
  const rowH = 512 / rows;
  const cols = 4;
  const colW = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const bx = c * colW + offset;
      const by = r * rowH;
      const shade = 186 + ((r * 11 + c * 17) % 28);

      const bg = sCtx.createLinearGradient(bx, by, bx, by + rowH);
      bg.addColorStop(0, `rgb(${shade + 20},${shade + 16},${shade + 8})`);
      bg.addColorStop(0.55, `rgb(${shade + 4},${shade + 2},${shade - 6})`);
      bg.addColorStop(1, `rgb(${shade - 16},${shade - 18},${shade - 24})`);
      sCtx.fillStyle = bg;
      sCtx.fillRect(bx + 5, by + 5, colW - 10, rowH - 10);

      // Chiseled edge bevel + mineral speckles
      sCtx.fillStyle = 'rgba(255,255,255,0.34)';
      sCtx.fillRect(bx + 5, by + 5, colW - 10, 6);
      sCtx.fillStyle = 'rgba(0,0,0,0.22)';
      sCtx.fillRect(bx + 5, by + rowH - 11, colW - 10, 6);
      for (let sp = 0; sp < 26; sp++) {
        const sx = bx + 8 + Math.random() * (colW - 16);
        const sy = by + 12 + Math.random() * (rowH - 24);
        sCtx.fillStyle = sp % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(40,36,32,0.16)';
        sCtx.fillRect(sx, sy, 4, 3);
      }

      sbCtx.fillStyle = '#eaeaea';
      sbCtx.fillRect(bx + 6, by + 6, colW - 12, rowH - 12);
      sbCtx.strokeStyle = '#a0a0a0';
      sbCtx.lineWidth = 4;
      sbCtx.strokeRect(bx + 8, by + 8, colW - 16, rowH - 16);
    }
  }
  const stoneBlock = new THREE.CanvasTexture(sCanvas);
  stoneBlock.wrapS = THREE.RepeatWrapping;
  stoneBlock.wrapT = THREE.RepeatWrapping;
  stoneBlock.colorSpace = THREE.SRGBColorSpace;
  stoneBlock.anisotropy = 8;

  const stoneBump = new THREE.CanvasTexture(sbCanvas);
  stoneBump.wrapS = THREE.RepeatWrapping;
  stoneBump.wrapT = THREE.RepeatWrapping;

  // 4. Shiny Brushed Brass Foil Texture
  const [brCanvas, brCtx] = makeCanvas(256);
  const brGrad = brCtx.createLinearGradient(0, 0, 256, 256);
  brGrad.addColorStop(0, '#ffea8c');
  brGrad.addColorStop(0.45, '#f5be36');
  brGrad.addColorStop(1, '#d1880f');
  brCtx.fillStyle = brGrad;
  brCtx.fillRect(0, 0, 256, 256);
  brCtx.strokeStyle = 'rgba(255, 252, 224, 0.36)';
  brCtx.lineWidth = 4;
  for (let i = -256; i < 512; i += 28) {
    brCtx.beginPath();
    brCtx.moveTo(i, 0);
    brCtx.lineTo(i + 256, 256);
    brCtx.stroke();
  }
  const brassMetal = new THREE.CanvasTexture(brCanvas);
  brassMetal.wrapS = THREE.RepeatWrapping;
  brassMetal.wrapT = THREE.RepeatWrapping;
  brassMetal.colorSpace = THREE.SRGBColorSpace;

  // 5. Juicy Botanical Fruit Skin (subtle natural mottled gradient + calyx top crown tint)
  const [fCanvas, fCtx] = makeCanvas(256);
  const fg = fCtx.createLinearGradient(0, 0, 0, 256);
  fg.addColorStop(0, '#c9f2a7'); // Fresh botanical green stem crown at top pole
  fg.addColorStop(0.11, '#ffffff');
  fg.addColorStop(0.65, '#f5f5f5');
  fg.addColorStop(1, '#cfcfcf');
  fCtx.fillStyle = fg;
  fCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 220; i++) {
    const x = Math.random() * 256;
    const y = 32 + Math.random() * 210;
    const r = 1.5 + Math.random() * 3.5;
    fCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.06)';
    fCtx.beginPath();
    fCtx.arc(x, y, r, 0, Math.PI * 2);
    fCtx.fill();
  }
  const fruitSkin = new THREE.CanvasTexture(fCanvas);
  fruitSkin.colorSpace = THREE.SRGBColorSpace;

  // 6. Faceted Crystal Shimmer Texture (for Prism Crystal & Solar Amber)
  const [crCanvas, crCtx] = makeCanvas(256);
  const cg = crCtx.createLinearGradient(0, 0, 256, 256);
  cg.addColorStop(0, '#ffffff');
  cg.addColorStop(0.5, '#e8e8e8');
  cg.addColorStop(1, '#ffffff');
  crCtx.fillStyle = cg;
  crCtx.fillRect(0, 0, 256, 256);
  crCtx.strokeStyle = 'rgba(255,255,255,0.65)';
  crCtx.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    crCtx.beginPath();
    crCtx.moveTo(i * 28 - 40, 0);
    crCtx.lineTo(i * 28 + 80, 256);
    crCtx.stroke();
  }
  const crystalFacet = new THREE.CanvasTexture(crCanvas);
  crystalFacet.colorSpace = THREE.SRGBColorSpace;

  // 7. Subtle Organic Fruit Dimple Bump Map
  const [bbCanvas, bbCtx] = makeCanvas(256);
  bbCtx.fillStyle = '#888888';
  bbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 180; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 2.5 + Math.random() * 4.5;
    const g = bbCtx.createRadialGradient(x, y, 0.5, x, y, r);
    g.addColorStop(0, 'rgba(180,180,180,0.45)');
    g.addColorStop(1, 'rgba(136,136,136,0)');
    bbCtx.fillStyle = g;
    bbCtx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const berryBump = new THREE.CanvasTexture(bbCanvas);
  berryBump.wrapS = THREE.RepeatWrapping;
  berryBump.wrapT = THREE.RepeatWrapping;

  // 8. Vivid Striped Giant Melon Texture
  const [mCanvas, mCtx] = makeCanvas(512);
  mCtx.fillStyle = '#4ad95b';
  mCtx.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 64) {
    mCtx.fillStyle = '#18752f';
    mCtx.beginPath();
    mCtx.moveTo(x, 0);
    for (let y = 0; y <= 512; y += 32) {
      mCtx.lineTo(x + 26 + ((y / 32) % 2) * 8, y);
    }
    for (let y = 512; y >= 0; y -= 32) {
      mCtx.lineTo(x + ((y / 32) % 2) * 6, y);
    }
    mCtx.closePath();
    mCtx.fill();

    mCtx.fillStyle = '#8bf58a';
    mCtx.fillRect(x + 34, 0, 6, 512);
  }
  const melonStripe = new THREE.CanvasTexture(mCanvas);
  melonStripe.wrapS = THREE.RepeatWrapping;
  melonStripe.wrapT = THREE.RepeatWrapping;
  melonStripe.colorSpace = THREE.SRGBColorSpace;
  melonStripe.anisotropy = 8;

  // 9. Radiant Pit Core Vortex
  const [pCanvas, pCtx] = makeCanvas(512);
  const grad = pCtx.createRadialGradient(256, 256, 12, 256, 256, 250);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.25, '#fff6a8');
  grad.addColorStop(0.55, '#ffb726');
  grad.addColorStop(0.84, '#eb5b1c');
  grad.addColorStop(1, '#5e1a05');
  pCtx.fillStyle = grad;
  pCtx.fillRect(0, 0, 512, 512);

  pCtx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  for (let r = 52; r <= 216; r += 44) {
    pCtx.lineWidth = 6;
    pCtx.beginPath();
    pCtx.arc(256, 256, r, 0, Math.PI * 2);
    pCtx.stroke();
  }
  pCtx.lineWidth = 10;
  for (let arm = 0; arm < 8; arm++) {
    const startA = (arm / 8) * Math.PI * 2;
    pCtx.beginPath();
    for (let t = 0; t < 1; t += 0.04) {
      const a = startA + t * 2.5;
      const rad = 24 + t * 218;
      const px = 256 + Math.cos(a) * rad;
      const py = 256 + Math.sin(a) * rad;
      if (t === 0) pCtx.moveTo(px, py);
      else pCtx.lineTo(px, py);
    }
    pCtx.stroke();
  }
  const pitCoreVortex = new THREE.CanvasTexture(pCanvas);
  pitCoreVortex.colorSpace = THREE.SRGBColorSpace;

  // 10. Neon-Yellow Roblox Tycoon Conveyor Belt
  const [cCanvas, cCtx] = makeCanvas(256);
  cCtx.fillStyle = '#383d47';
  cCtx.fillRect(0, 0, 256, 256);
  cCtx.fillStyle = '#252932';
  for (let y = 0; y < 256; y += 32) {
    cCtx.fillRect(0, y, 256, 6);
  }
  cCtx.strokeStyle = '#ffdf3b';
  cCtx.lineWidth = 18;
  cCtx.lineCap = 'round';
  cCtx.lineJoin = 'round';
  for (let y = -64; y <= 320; y += 64) {
    cCtx.beginPath();
    cCtx.moveTo(32, y + 36);
    cCtx.lineTo(128, y + 4);
    cCtx.lineTo(224, y + 36);
    cCtx.stroke();
  }
  const conveyorBelt = new THREE.CanvasTexture(cCanvas);
  conveyorBelt.wrapS = THREE.RepeatWrapping;
  conveyorBelt.wrapT = THREE.RepeatWrapping;
  conveyorBelt.repeat.set(1, 7);
  conveyorBelt.colorSpace = THREE.SRGBColorSpace;
  conveyorBelt.anisotropy = 8;

  // 11. Soft sparkle glow sprite
  const [gCanvas, gCtx] = makeCanvas(64);
  const sg = gCtx.createRadialGradient(32, 32, 1, 32, 32, 30);
  sg.addColorStop(0, 'rgba(255, 255, 255, 1)');
  sg.addColorStop(0.45, 'rgba(255, 236, 148, 0.72)');
  sg.addColorStop(1, 'rgba(255, 220, 120, 0)');
  gCtx.fillStyle = sg;
  gCtx.fillRect(0, 0, 64, 64);
  const softGlow = new THREE.CanvasTexture(gCanvas);
  softGlow.colorSpace = THREE.SRGBColorSpace;

  return {
    terrainDetail,
    terrainBump,
    woodGrain,
    woodBump,
    stoneBlock,
    stoneBump,
    brassMetal,
    fruitSkin,
    crystalFacet,
    berryBump,
    melonStripe,
    pitCoreVortex,
    conveyorBelt,
    softGlow,
    studTile: studPair.map,
    studBump: studPair.bump,
  };
}
