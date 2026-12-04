import * as THREE from 'three';
import { textureLibrary } from './textures.js';

/**
 * Shared PBR materials. Geometry uses world-scale UVs (1 UV unit = `scale`
 * metres, see StaticBuilder.worldUV) so materials are shared and batched.
 */
let cache = null;

export function createMaterials() {
  if (cache) return cache;
  const T = (n) => textureLibrary.get(n);
  const std = (opts) => new THREE.MeshStandardMaterial(opts);

  cache = {
    plaster: std({ ...T('plaster'), color: 0xd8d0c2, roughness: 1 }),
    ceiling: std({ ...T('ceiling'), color: 0x9a9286, roughness: 1 }),
    stone: std({ ...T('stone'), color: 0xcfc7b8, roughness: 1 }),
    stoneTrim: std({ ...T('marble'), color: 0x9f978a, roughness: 0.9 }),
    floor: std({ ...T('woodFloor'), color: 0xc8b8a4, roughness: 1 }),
    wood: std({ ...T('woodDark'), color: 0xc0aa96, roughness: 1 }),
    woodLight: std({ ...T('woodDark'), color: 0xe8d4bc, roughness: 1 }),
    doorWood: std({ ...T('doorWood'), color: 0xc4ae98, roughness: 1 }),
    wainscot: std({ ...T('wainscot'), color: 0xb09c88, roughness: 1 }),
    paper: std({ ...T('paper'), roughness: 0.95, side: THREE.DoubleSide }),
    iron: std({ ...T('iron'), color: 0x9a948c, metalness: 0.75, roughness: 1 }),
    chain: std({ ...T('iron'), color: 0xb8b0a2, metalness: 0.45, roughness: 0.55 }),
    bronze: std({ ...T('bronze'), color: 0xb8a890, metalness: 0.7, roughness: 1 }),
    brass: std({ ...T('bronze'), color: 0xc8b48a, metalness: 0.55, roughness: 0.5 }),
    marble: std({ ...T('marble'), roughness: 1 }),
    plastic: std({ ...T('plastic'), roughness: 1 }),
    plasticDark: std({ ...T('plastic'), color: 0x55524a, roughness: 1 }),
    carpet: std({ ...T('carpet'), roughness: 1 }),
    rubber: std({ color: 0x1b1a18, roughness: 0.85 }),
    cable: std({ color: 0x2a2825, roughness: 0.6 }),
    cableBeige: std({ color: 0x8f8670, roughness: 0.6 }),
    black: std({ color: 0x0c0b0a, roughness: 0.7 }),
    rope: std({ color: 0x4a2622, roughness: 0.9 }),
    fabric: std({ color: 0x77705f, roughness: 1, side: THREE.DoubleSide }),
    leather: std({ color: 0x3a2a1e, roughness: 0.7 }),
    glass: new THREE.MeshStandardMaterial({
      color: 0x9fa7a2, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.14,
      depthWrite: false, envMapIntensity: 1.2,
    }),
    windowGlass: new THREE.MeshStandardMaterial({
      color: 0xb9bdb6, emissive: 0xb7b3a4, emissiveIntensity: 0.55, roughness: 0.6,
      transparent: true, opacity: 0.92,
    }),
    lampShade: std({ color: 0x3e4a32, roughness: 0.35, metalness: 0.1, emissive: 0x1a2410, emissiveIntensity: 0.2 }),
    bulb: new THREE.MeshBasicMaterial({ color: 0xffe2b0 }),
    debris: std({ ...T('plaster'), color: 0x9a9080, roughness: 1 }),
    darkness: new THREE.MeshBasicMaterial({ color: 0x050403 }),
  };
  cache.wood.name = 'wood';
  return cache;
}

/**
 * Materials of the later eras (2026 lab, memory map, 2046 exhibition).
 * Created lazily when those wings are first built, so their textures are not
 * generated at start-up.
 */
export function ensureModernMaterials(mats) {
  if (mats.concrete) return mats;
  const T = (n, r) => textureLibrary.get(n, r);
  const std = (opts) => new THREE.MeshStandardMaterial(opts);
  Object.assign(mats, {
    concrete: std({ ...T('concrete'), color: 0xb4b6b8, roughness: 0.85 }),
    concreteWall: std({ ...T('concrete'), color: 0x8e949a, roughness: 1 }),
    tiles: std({ ...T('tiles'), color: 0xb8bcc2, roughness: 0.5, metalness: 0.1 }),
    plasterCool: std({ ...T('plaster'), color: 0xb8bcbf, roughness: 1 }),
    acoustic: std({ color: 0x23272c, roughness: 1 }),
    metalDark: std({ color: 0x2a2d31, metalness: 0.65, roughness: 0.42 }),
    steel: std({ color: 0x8d9298, metalness: 0.85, roughness: 0.32 }),
    aluminium: std({ color: 0xb9bdc2, metalness: 0.8, roughness: 0.35 }),
    blackGloss: std({ color: 0x0b0c0e, metalness: 0.3, roughness: 0.18 }),
    plasticBlack: std({ color: 0x17181b, roughness: 0.55 }),
    plasticWhite: std({ color: 0xd9dbdc, roughness: 0.45 }),
    shellWhite: std({ color: 0xe6e8ea, metalness: 0.15, roughness: 0.28 }),
    deskTop: std({ ...T('woodDark'), color: 0x8a7a6a, roughness: 0.75 }),
    ledTeal: new THREE.MeshBasicMaterial({ color: 0x6fd7e0 }),
    ledViolet: new THREE.MeshBasicMaterial({ color: 0x9a86d8 }),
    ledWarm: new THREE.MeshBasicMaterial({ color: 0xffe0b8 }),
    holo: new THREE.MeshBasicMaterial({ color: 0x8fe3f0, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }),
    glassClear: new THREE.MeshStandardMaterial({ color: 0xc8d4dc, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.12, depthWrite: false }),
  });
  return mats;
}

export function disposeMaterials() {
  if (!cache) return;
  for (const m of Object.values(cache)) m.dispose();
  cache = null;
}
