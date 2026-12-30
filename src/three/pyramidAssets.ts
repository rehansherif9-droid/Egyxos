import * as THREE from 'three';

export interface PyramidTextureSet {
  colorMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  goldMap: THREE.CanvasTexture;
}

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Generates high-resolution procedural limestone masonry maps matching the
 * warm golden-ochre stepped stone courses of Reference 1.
 */
export function createPyramidTextures(
  maxAnisotropy: number
): PyramidTextureSet {
  const size = 1024;
  const rng = seededRandom(202604);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = size;
  heightCanvas.height = size;
  const hCtx = heightCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  // Base mortar fill (deep warm brown-ochre in recesses)
  cCtx.fillStyle = '#5a3d1f';
  cCtx.fillRect(0, 0, size, size);

  hCtx.fillStyle = '#282828';
  hCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#f2f2f2';
  rCtx.fillRect(0, 0, size, size);

  // Horizontal stepped masonry courses — thicker at base, finer near apex
  let y = 0;
  let rowIndex = 0;
  while (y < size) {
    const progress = y / size; // 0 = top (apex), 1 = bottom (base)
    const courseHeight = Math.round(14 + progress * 16 + (rng() - 0.5) * 4);
    const actualH = Math.min(courseHeight, size - y);

    let x = -Math.round(rng() * 24);
    while (x < size) {
      const blockW = Math.round(28 + progress * 34 + rng() * 38);
      const seamX = 2 + Math.round(rng() * 2);
      const seamY = 2 + Math.round(rng() * 2);

      // Sun-baked honey-ochre limestone variation matching Ref 1
      const toneShift = (rng() - 0.5) * 26;
      const warmBand = Math.sin(rowIndex * 0.45) * 10;
      const red = Math.max(120, Math.min(238, Math.round(198 + toneShift + warmBand)));
      const green = Math.max(85, Math.min(198, Math.round(146 + toneShift * 0.78 + warmBand * 0.75)));
      const blue = Math.max(42, Math.min(130, Math.round(80 + toneShift * 0.48 + warmBand * 0.45)));

      const bx = x + seamX;
      const by = y + seamY;
      const bw = Math.max(6, blockW - seamX * 2);
      const bh = Math.max(6, actualH - seamY * 2);

      // Subtle vertical bevel lighting on each stone course
      const blockGrad = cCtx.createLinearGradient(0, by, 0, by + bh);
      blockGrad.addColorStop(0, `rgb(${Math.min(248, red + 20)}, ${Math.min(212, green + 16)}, ${Math.min(145, blue + 12)})`);
      blockGrad.addColorStop(0.55, `rgb(${red}, ${green}, ${blue})`);
      blockGrad.addColorStop(1, `rgb(${Math.max(70, red - 34)}, ${Math.max(50, green - 28)}, ${Math.max(25, blue - 18)})`);
      cCtx.fillStyle = blockGrad;
      cCtx.fillRect(bx, by, bw, bh);

      // Micro-chisel speckles / weathered pitting on face
      const speckCount = Math.floor((bw * bh) / 85);
      for (let s = 0; s < speckCount; s++) {
        const sx = bx + rng() * bw;
        const sy = by + rng() * bh;
        const light = rng() > 0.55;
        cCtx.fillStyle = light
          ? `rgba(248, 224, 175, ${0.12 + rng() * 0.14})`
          : `rgba(72, 46, 20, ${0.12 + rng() * 0.18})`;
        cCtx.fillRect(sx, sy, 1 + rng() * 2.5, 1 + rng() * 2);
      }

      // Height value for this stone block (varied protrusion for authentic stepped look)
      const hVal = Math.round(135 + rng() * 98);
      const hGrad = hCtx.createLinearGradient(0, by, 0, by + bh);
      hGrad.addColorStop(0, `rgb(${Math.min(255, hVal + 20)}, ${Math.min(255, hVal + 20)}, ${Math.min(255, hVal + 20)})`);
      hGrad.addColorStop(0.7, `rgb(${hVal}, ${hVal}, ${hVal})`);
      hGrad.addColorStop(1, `rgb(${Math.max(40, hVal - 55)}, ${Math.max(40, hVal - 55)}, ${Math.max(40, hVal - 55)})`);
      hCtx.fillStyle = hGrad;
      hCtx.fillRect(bx, by, bw, bh);

      // Roughness per block (slightly varied matte-satin limestone)
      const rVal = Math.round(158 + rng() * 58);
      rCtx.fillStyle = `rgb(${rVal}, ${rVal}, ${rVal})`;
      rCtx.fillRect(bx, by, bw, bh);

      x += blockW;
    }

    // Crisp horizontal ledge shadow under every course
    cCtx.fillStyle = 'rgba(40, 25, 10, 0.52)';
    cCtx.fillRect(0, y + actualH - 2, size, 2);
    hCtx.fillStyle = 'rgb(20, 20, 20)';
    hCtx.fillRect(0, y + actualH - 3, size, 3);

    y += actualH;
    rowIndex++;
  }

  // Convert height canvas to tangent-space normal map
  const hData = hCtx.getImageData(0, 0, size, size).data;
  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const nCtx = normalCanvas.getContext('2d')!;
  const nImg = nCtx.createImageData(size, size);
  const strength = 3.2;

  for (let py = 0; py < size; py++) {
    const pyUp = (py - 1 + size) % size;
    const pyDown = (py + 1) % size;
    for (let px = 0; px < size; px++) {
      const pxLeft = (px - 1 + size) % size;
      const pxRight = (px + 1) % size;

      const hL = hData[(py * size + pxLeft) * 4] / 255;
      const hR = hData[(py * size + pxRight) * 4] / 255;
      const hU = hData[(pyUp * size + px) * 4] / 255;
      const hD = hData[(pyDown * size + px) * 4] / 255;

      let nx = (hL - hR) * strength;
      let ny = (hU - hD) * strength;
      let nz = 1.0;
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx /= len;
      ny /= len;
      nz /= len;

      const idx = (py * size + px) * 4;
      nImg.data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      nImg.data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      nImg.data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      nImg.data[idx + 3] = 255;
    }
  }
  nCtx.putImageData(nImg, 0, 0);

  // Subtle brushed gold texture for the apex capstone & trim bands
  const goldCanvas = document.createElement('canvas');
  goldCanvas.width = 256;
  goldCanvas.height = 256;
  const gCtx = goldCanvas.getContext('2d')!;
  gCtx.fillStyle = '#e4b761';
  gCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 600; i++) {
    const gy = rng() * 256;
    gCtx.fillStyle =
      rng() > 0.5
        ? `rgba(255, 238, 184, ${0.08 + rng() * 0.14})`
        : `rgba(155, 108, 34, ${0.08 + rng() * 0.14})`;
    gCtx.fillRect(0, gy, 256, 1 + rng() * 1.4);
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.anisotropy = maxAnisotropy;

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = maxAnisotropy;

  const goldMap = new THREE.CanvasTexture(goldCanvas);
  goldMap.colorSpace = THREE.SRGBColorSpace;
  goldMap.anisotropy = maxAnisotropy;

  return { colorMap, normalMap, roughnessMap, goldMap };
}

/**
 * Builds a composite stepped square-base golden pyramid assembly
 * matching the iconic Great Pyramid silhouette & serrated stone ridges of Reference 1.
 */
export function buildGoldenPyramid(textures: PyramidTextureSet): {
  group: THREE.Group;
  dispose: () => void;
} {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  // Primary stone material (rich warm honey limestone with normal depth)
  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.colorMap,
    normalMap: textures.normalMap,
    normalScale: new THREE.Vector2(1.45, 1.45),
    roughnessMap: textures.roughnessMap,
    roughness: 0.92,
    metalness: 0.08,
    color: new THREE.Color('#f4d299'),
  });
  materials.push(stoneMat);

  // Slightly darker weathered stone for stepped outer courses
  const ledgeStoneMat = new THREE.MeshStandardMaterial({
    map: textures.colorMap,
    normalMap: textures.normalMap,
    normalScale: new THREE.Vector2(1.6, 1.6),
    roughness: 0.88,
    metalness: 0.1,
    color: new THREE.Color('#dbb06d'),
  });
  materials.push(ledgeStoneMat);

  // Radiant brushed-gold capstone material (high contrast against matte limestone)
  const goldCapMat = new THREE.MeshPhysicalMaterial({
    map: textures.goldMap,
    color: new THREE.Color('#f0c56c'),
    metalness: 0.88,
    roughness: 0.24,
    clearcoat: 0.35,
    clearcoatRoughness: 0.25,
  });
  materials.push(goldCapMat);

  // Dark carved basalt/bronze recessed detail material
  const recessMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#3b2916'),
    roughness: 0.82,
    metalness: 0.22,
  });
  materials.push(recessMat);

  // 1. Primary monument core (4-sided pyramid, faces aligned straight to +Z/+X/-Z/-X)
  const totalHeight = 3.55;
  const baseHalf = 2.92;
  const baseRadius = baseHalf * Math.SQRT2;

  const coreGeo = new THREE.ConeGeometry(baseRadius, totalHeight, 4, 1);
  // Rotate so flat faces align strictly along ±X and ±Z axes
  coreGeo.rotateY(Math.PI / 4);
  coreGeo.translate(0, totalHeight / 2, 0);
  // Convert to non-indexed for razor-sharp flat face shading & crisp corner ridge contrast
  const crispCoreGeo = coreGeo.toNonIndexed();
  coreGeo.dispose();
  crispCoreGeo.computeVertexNormals();
  geometries.push(crispCoreGeo);

  const coreMesh = new THREE.Mesh(crispCoreGeo, stoneMat);
  coreMesh.castShadow = true;
  coreMesh.receiveShadow = true;
  group.add(coreMesh);

  // 2. Stepped horizontal limestone tier collars for authentic serrated silhouette edges
  const tierCount = 26;
  const tierHeight = (totalHeight * 0.9) / tierCount;
  const dummy = new THREE.Object3D();
  const unitBoxGeo = new THREE.BoxGeometry(1, tierHeight * 0.96, 1);
  geometries.push(unitBoxGeo);

  const tierInstanced = new THREE.InstancedMesh(
    unitBoxGeo,
    ledgeStoneMat,
    tierCount
  );
  tierInstanced.castShadow = true;
  tierInstanced.receiveShadow = true;
  const tierColor = new THREE.Color();

  for (let i = 0; i < tierCount; i++) {
    const t = (i + 0.5) / tierCount;
    const yPos = t * totalHeight * 0.9;
    const halfWidth = baseHalf * (1 - yPos / totalHeight);
    // Subtle organic jitter per course gives the iconic Giza serrated edge
    const overhang = 1.008 + ((i * 7) % 5) * 0.0055;
    const side = halfWidth * 2 * overhang;
    dummy.position.set(0, yPos, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(side, 1, side);
    dummy.updateMatrix();
    tierInstanced.setMatrixAt(i, dummy.matrix);

    const shade = 0.88 + ((i * 13) % 7) * 0.032;
    tierColor.setRGB(shade, shade * 0.97, shade * 0.9);
    tierInstanced.setColorAt(i, tierColor);
  }
  tierInstanced.instanceMatrix.needsUpdate = true;
  if (tierInstanced.instanceColor) {
    tierInstanced.instanceColor.needsUpdate = true;
  }
  tierInstanced.computeBoundingSphere();
  group.add(tierInstanced);

  // 3. Gilded Pyramidion Capstone (subtle gleaming tip honoring the original golden benben)
  const capHeight = 0.42;
  const capBaseWidth = (baseHalf * (capHeight / totalHeight)) * 1.03;
  const capGeo = new THREE.ConeGeometry(capBaseWidth * Math.SQRT2, capHeight, 4, 1);
  capGeo.rotateY(Math.PI / 4);
  capGeo.translate(0, totalHeight - capHeight / 2 + 0.025, 0);
  const crispCapGeo = capGeo.toNonIndexed();
  capGeo.dispose();
  crispCapGeo.computeVertexNormals();
  geometries.push(crispCapGeo);

  const capMesh = new THREE.Mesh(crispCapGeo, goldCapMat);
  capMesh.castShadow = true;
  group.add(capMesh);

  // 4. Stepped golden-limestone plinth slab grounding the pyramid base
  const plinthGeo = new THREE.BoxGeometry(baseHalf * 2.12, 0.14, baseHalf * 2.12);
  plinthGeo.translate(0, 0.07, 0);
  geometries.push(plinthGeo);
  const plinthMesh = new THREE.Mesh(plinthGeo, ledgeStoneMat);
  plinthMesh.receiveShadow = true;
  group.add(plinthMesh);

  // 5. Recessed chevron entrance portico on the front face (+Z) for authentic Giza detail
  const slopeAngle = Math.atan2(baseHalf, totalHeight);
  const porticoY = 0.95;
  const porticoZ = baseHalf * (1 - porticoY / totalHeight) + 0.015;
  const porticoGroup = new THREE.Group();
  porticoGroup.position.set(0, porticoY, porticoZ);
  porticoGroup.rotation.x = -slopeAngle;

  const lintelGeo = new THREE.BoxGeometry(0.46, 0.34, 0.08);
  geometries.push(lintelGeo);
  const lintelMesh = new THREE.Mesh(lintelGeo, recessMat);
  porticoGroup.add(lintelMesh);

  const frameGeo = new THREE.BoxGeometry(0.58, 0.08, 0.11);
  geometries.push(frameGeo);
  const topFrame = new THREE.Mesh(frameGeo, goldCapMat);
  topFrame.position.set(0, 0.19, 0.01);
  porticoGroup.add(topFrame);

  group.add(porticoGroup);

  // 6. Subtle gold corner trim studs near the pyramidion transition
  const collarGeo = new THREE.BoxGeometry(capBaseWidth * 2.08, 0.03, capBaseWidth * 2.08);
  collarGeo.translate(0, totalHeight - capHeight + 0.01, 0);
  geometries.push(collarGeo);
  const collarMesh = new THREE.Mesh(collarGeo, goldCapMat);
  group.add(collarMesh);

  // Center vertically inside hero viewport framing
  group.position.set(0, -0.05, 0);

  return {
    group,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.colorMap.dispose();
      textures.normalMap.dispose();
      textures.roughnessMap.dispose();
      textures.goldMap.dispose();
    },
  };
}
