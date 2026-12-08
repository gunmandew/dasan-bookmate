import * as T from 'three';
import { buildRoundedHead } from './mascot-head';

// Rebuilt from the supplied front/side/back plush reference. Skin and wings stay fixed.
export function buildMascot(root: T.Group, fur: T.Material, coat: T.Material) {
  const cream = new T.MeshPhysicalMaterial({ color: '#fff6e8', roughness: 0.6, clearcoat: 0.1 });

  const mesh = (
    geometry: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    material: T.Material = fur,
    parent: T.Group = root
  ) => {
    const m = new T.Mesh(geometry, material);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  const ball = (
    x: number,
    y: number,
    z: number,
    r: number,
    mat: T.Material = fur,
    parent: T.Group = root
  ) => mesh(new T.SphereGeometry(r, 36, 28), x, y, z, mat, parent);

  const roundedShape = (shape: T.Shape, depth: number, bevel: number) =>
    new T.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelSegments: 6,
      steps: 1,
      bevelSize: bevel,
      bevelThickness: bevel,
      curveSegments: 20,
    });

  // 1. 바시티 점퍼 몸통 (외부에서 넘어온 coat 머티리얼로 색상 변경 유지)
  const jacketPoints = new T.SplineCurve(
    [
      new T.Vector2(0, 0.38),
      new T.Vector2(0.34, 0.38),
      new T.Vector2(0.42, 0.43),
      new T.Vector2(0.43, 0.58),
      new T.Vector2(0.38, 0.92),
      new T.Vector2(0.30, 1.08),
      new T.Vector2(0, 1.08),
    ]
  ).getPoints(48);
  const jacket=new T.LatheGeometry(jacketPoints,64);
  mesh(jacket, 0, 0, 0, coat);

  // 2. 머리 (mascot-head.ts)
  buildRoundedHead(root, fur);

  // 3. 넥라인·밑단 시보리 & 앞여밈 버튼
  const band = (y: number, r: number, thickness: number, mat: T.Material) => {
    const m = mesh(new T.TorusGeometry(r, thickness, 12, 48), 0, y, 0, mat);
    m.rotation.x = Math.PI / 2;
    return m;
  };
  band(1.035, 0.29, 0.032, cream);
  band(1.005, 0.30, 0.016, coat);
  band(0.422, 0.396, 0.02, cream);
  band(0.465, 0.409, 0.013, cream);

  mesh(new T.BoxGeometry(0.022, 0.51, 0.02), -0.035, 0.72, 0.405, cream);
  for (const y of [0.52, 0.72, 0.92]) {
    const button = ball(0.015, y, 0.425, 0.036, cream);
    button.scale.z = 0.4;
  }

  // 4. 왼쪽 가슴 'K' 로고 (점퍼 곡면에 맞춰 살짝 회전/전진 배치)
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);
  ctx.fillStyle = '#fff8eb';
  ctx.font = 'bold 200px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('K', 128, 136);

  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const kBadge = mesh(
    new T.PlaneGeometry(0.22, 0.26),
    0.22,
    0.81,
    0.34,
    new T.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  kBadge.rotation.y = 0.42;

  // 5. 팔·소매·손
  const arms: T.Group[] = [];
  for (const side of [-1, 1]) {
    const arm = new T.Group();
    arm.position.set(side * 0.34, 0.96, 0);
    arm.rotation.z = side * 0.65;
    root.add(arm);
    arms.push(arm);

    mesh(new T.CapsuleGeometry(0.145, 0.2, 16, 32), 0, -0.13, 0, cream, arm);
    for (const y of [-0.285, -0.325]) {
      const cuff = mesh(new T.TorusGeometry(0.135, 0.018, 10, 28), 0, y, 0, coat, arm);
      cuff.rotation.x = Math.PI / 2;
    }
    const hand = ball(0, -0.385, 0.015, 0.145, fur, arm);
    hand.scale.y = 1.1;
  }

  // 6. 다리
  const legs: T.Mesh[] = [];
  for (const side of [-1, 1]) {
    const leg = mesh(new T.CapsuleGeometry(0.16, 0.19, 16, 32), side * 0.2, 0.19, 0.015);
    legs.push(leg);
  }

  // 7. 날개
  const wing = new T.Shape();
  wing.moveTo(0.25, 0.98);
  wing.quadraticCurveTo(0.42, 1.18, 0.57, 1.0);
  wing.quadraticCurveTo(0.74, 0.84, 0.81, 0.63);
  wing.quadraticCurveTo(0.63, 0.75, 0.58, 0.57);
  wing.quadraticCurveTo(0.46, 0.7, 0.36, 0.54);
  wing.quadraticCurveTo(0.37, 0.82, 0.25, 0.98);

  const wingGeo = roundedShape(wing, 0.06, 0.035);
  for (const side of [-1, 1]) {
    const m = mesh(wingGeo.clone(), 0, 0, -0.35);
    m.scale.x = side;
    m.rotation.y = side * 0.12;
  }
  wingGeo.dispose();

  // 8. 꼬리 (고깔 원뿔 대신 둥근 끝과 작은 등 돌기)
  const tailCurve = new T.CatmullRomCurve3([
    new T.Vector3(0, 0.47, -0.24),
    new T.Vector3(0, 0.34, -0.52),
    new T.Vector3(0.03, 0.36, -0.76),
  ]);
  mesh(new T.TubeGeometry(tailCurve, 28, 0.11, 18, false), 0, 0, 0);
  const tailEnd = ball(0.03, 0.36, -0.77, 0.105);
  tailEnd.scale.set(1.0, 0.9, 1.25);

  for (const z of [-0.48, -0.64]) {
    const spike = mesh(new T.ConeGeometry(0.04, 0.09, 16), 0, 0.45, z);
    spike.rotation.x = -0.25;
  }

  // 9. 책 소품
  const bookCover = new T.MeshStandardMaterial({ color: '#7f3a32', roughness: 1 });
  const book = new T.Group();
  book.position.set(0, 0.82, 0.48);
  for (const side of [-1, 1]) {
    const cover = mesh(new T.BoxGeometry(0.32, 0.04, 0.41), side * 0.15, -0.03, 0, bookCover, book);
    cover.rotation.z = side * 0.2;
    const page = mesh(new T.BoxGeometry(0.29, 0.04, 0.38), side * 0.15, 0.005, 0, cream, book);
    page.rotation.z = side * 0.2;
  }
  root.add(book);
  book.visible = false;

  return { book, legs, arms };
}