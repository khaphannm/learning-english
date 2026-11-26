import { ChunkItem } from '../types';

export interface ScriptSegment {
  text: string;
  chunk?: ChunkItem;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function segmentScriptWithChunks(script: string, chunks: ChunkItem[]): ScriptSegment[] {
  const validChunks = chunks
    .filter((c) => c.phrase.trim().length > 0)
    .sort((a, b) => b.phrase.length - a.phrase.length);

  if (validChunks.length === 0) {
    return [{ text: script }];
  }

  const pattern = validChunks.map((c) => escapeRegExp(c.phrase)).join('|');
  const regex = new RegExp(`(${pattern})`, 'gi');
  const parts = script.split(regex);

  return parts
    .filter((part) => part.length > 0)
    .map((part) => {
      const lower = part.toLowerCase();
      const matched = validChunks.find((c) => c.phrase.toLowerCase() === lower);
      return matched ? { text: part, chunk: matched } : { text: part };
    });
}
