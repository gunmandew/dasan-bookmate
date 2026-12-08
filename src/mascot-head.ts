import * as T from 'three';

// Rounded volumes throughout: the white face is vertex color on the same curved
// surface, rather than an extruded plate or a separate flat mask.
export function buildRoundedHead(root: T.Group, fur: T.Material) {
  const gold = new T.Color('#f3d68d');
  const white = new T.Color('#fff6e8');
  const faceMaterial = new T.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.5, clearcoat: 0.18, clearcoatRoughness: 0.6,
  });
  const ink = new T.MeshPhysicalMaterial({ color: '#513729', roughness: 0.32, clearcoat: 0.35 });
  const blush = new T.MeshStandardMaterial({ color: '#eaa38c', roughness: 0.8 });
  const cream = new T.MeshStandardMaterial({ color: '#fff6e8', roughness: 0.78 });
  const tongueMat = new T.MeshStandardMaterial({ color: '#dc8f7c', roughness: 0.8 });

  const mesh = (
    g: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    m: T.Material = fur
  ) => {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = true;
    o.receiveShadow = true;
    root.add(o);
    return o;
  };

  const ball = (
    x: number,
    y: number,
    z: number,
    r: number,
    m: T.Material = fur
  ) => mesh(new T.SphereGeometry(r, 48, 32), x, y, z, m);

  function faceColors(g: T.SphereGeometry, threshold: number) {
    const p = g.getAttribute('position');
    const colors = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const z = p.getZ(i);
      const line = threshold + 0.34 * Math.abs(x);
      const lower = 1 - T.MathUtils.smoothstep(y, line - 0.04, line + 0.04);
      const front = T.MathUtils.smoothstep(z, -0.15, 0.32);
      const c = gold.clone().lerp(white, lower * front);
      colors.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    return g;
  }

  // 1. 머리 본체
  const headGeometry = new T.SphereGeometry(1, 96, 64);
  faceColors(headGeometry, -0.14);
  const headPositions = headGeometry.getAttribute('position');
  for (let i = 0; i < headPositions.count; i++) {
    const x = headPositions.getX(i), y = headPositions.getY(i), z = headPositions.getZ(i);
    // Ears and cheek tips grow from the head surface, avoiding separate horn seams.
    const ears = Math.exp(-Math.pow((Math.abs(x) - 0.64) / 0.20, 2))
      * T.MathUtils.smoothstep(y, 0.40, 0.85) * Math.exp(-Math.pow((z + 0.08) / 0.7, 2));
    const crown = 0.17 * Math.exp(-Math.pow(x / 0.40, 2)) * T.MathUtils.smoothstep(y, 0.45, 0.90);
    const cheekTip = 0.11 * Math.exp(-Math.pow((y - 0.08) / 0.19, 2))
      * T.MathUtils.smoothstep(Math.abs(x), 0.65, 0.95) * Math.exp(-Math.pow(z / 0.7, 2));
    headPositions.setXYZ(i, x + Math.sign(x) * cheekTip, y - crown + ears * 0.46, z);
  }
  headGeometry.computeVertexNormals();
  const head = mesh(headGeometry, 0, 1.63, 0, faceMaterial);
  head.scale.set(0.72, 0.55, 0.5);

  // 2. 귀(뿔)
  for (const side of [-1, 1]) {
    // 볼터치
    const cheek = ball(side * 0.45, 1.47, 0.37, 0.125, blush);
    cheek.scale.set(1, 1, 0.28);
    cheek.rotation.y = side * 0.55;

    // 눈
    const eye = ball(side * 0.25, 1.65, 0.482, 0.058, ink);
    eye.scale.set(0.88, 1.05, 0.45);
    eye.rotation.y = side * 0.28;

    // 눈썹
    const brow = mesh(new T.CapsuleGeometry(0.014, 0.075, 6, 12), side * 0.25, 1.81, 0.455, ink);
    brow.rotation.z = side * -1.22;
  }

  // 3. 입·혀·입술·송곳니 (깊이 순서와 곡률을 정리해 뭉개짐 완화)
  const surfaceZ = (x: number, y: number) =>
    0.5 * Math.sqrt(Math.max(0, 1 - (x / 0.72) ** 2 - ((y - 1.63) / 0.55) ** 2));
  const facePatch = (shape: T.Shape, material: T.Material, depth: number) => {
    const geometry = new T.ShapeGeometry(shape, 24);
    const p = geometry.getAttribute('position');
    for (let i = 0; i < p.count; i++) p.setZ(i, surfaceZ(p.getX(i), p.getY(i)) + depth);
    geometry.computeVertexNormals();
    return mesh(geometry, 0, 0, 0, material);
  };
  const mouthShape = new T.Shape();
  mouthShape.moveTo(-0.13, 1.425);
  mouthShape.quadraticCurveTo(0, 1.375, 0.13, 1.425);
  mouthShape.quadraticCurveTo(0.115, 1.295, 0, 1.295);
  mouthShape.quadraticCurveTo(-0.115, 1.295, -0.13, 1.425);
  facePatch(mouthShape, ink, 0.008);
  const tongueShape = new T.Shape();
  tongueShape.moveTo(-0.087, 1.355);
  tongueShape.quadraticCurveTo(0, 1.385, 0.087, 1.355);
  tongueShape.quadraticCurveTo(0.065, 1.313, 0, 1.313);
  tongueShape.quadraticCurveTo(-0.065, 1.313, -0.087, 1.355);
  facePatch(tongueShape, tongueMat, 0.012);

  const lip = new T.CatmullRomCurve3([
    new T.Vector3(-0.13, 1.425, surfaceZ(-0.13, 1.425) + 0.018),
    new T.Vector3(-0.075, 1.405, surfaceZ(-0.075, 1.405) + 0.018),
    new T.Vector3(0, 1.40, surfaceZ(0, 1.40) + 0.018),
    new T.Vector3(0.075, 1.405, surfaceZ(0.075, 1.405) + 0.018),
    new T.Vector3(0.13, 1.425, surfaceZ(0.13, 1.425) + 0.018),
  ]);
  mesh(new T.TubeGeometry(lip, 28, 0.012, 10, false), 0, 0, 0, ink);

  for (const x of [-0.072, 0.072]) {
    const tooth = mesh(new T.ConeGeometry(0.018, 0.042, 16), x, 1.388, surfaceZ(x, 1.388) + 0.022, cream);
    tooth.rotation.z = Math.PI;
    tooth.rotation.x = -0.12;
  }
}
