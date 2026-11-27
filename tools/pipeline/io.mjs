// Shared NodeIO setup for the asset pipeline (ARCHITECTURE §15). Reads untrusted pack GLBs as data only.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import draco3d from 'draco3dgltf';

export const RAW_ROOT = process.env.ISLA_ASSETS ?? '/home/claude/assets';
/** Packs the pipeline may read. cardboard / fall-guys / candy-shop are never opened (ART_DIRECTION §8). */
export const READABLE_PACKS = ['nature', 'castle-low-poly', 'beach-2', 'noel', 'construction', 'golf', 'street-furniture', 'casino', 'medieval-dungeon'];
export const EXCLUDED_PACKS = ['cardboard', 'fall-' + 'guys', 'candy-shop'];

export async function createIO() {
  return new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({
      'draco3d.decoder': await draco3d.createDecoderModule(),
      'draco3d.encoder': await draco3d.createEncoderModule(),
    });
}

export const rawPath = (pack, file) => `${RAW_ROOT}/${pack}/${pack}/${file}`;
