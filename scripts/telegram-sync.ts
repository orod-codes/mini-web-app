import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { Wallpaper, Ringtone } from '../src/types';

type TgPhotoSize = { file_id: string; width: number; height: number; file_size?: number };
type TgAudio = { file_id: string; duration?: number; performer?: string; title?: string; mime_type?: string };
type TgDocument = { file_id: string; file_name?: string; mime_type?: string };
type TgMessage = {
  message_id: number;
  date: number;
  chat: { id: number; type?: string; title?: string; username?: string };
  caption?: string;
  text?: string;
  photo?: TgPhotoSize[];
  audio?: TgAudio;
  document?: TgDocument;
};
type TgUpdate = { update_id: number; message?: TgMessage; channel_post?: TgMessage };

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const ADMIN_CHAT_ID = process.env.TELEGRAM_ADMIN_CHAT_ID
  ? Number(process.env.TELEGRAM_ADMIN_CHAT_ID)
  : undefined;

if (!BOT_TOKEN) {
  console.error('Missing TELEGRAM_BOT_TOKEN in your .env');
  process.exit(1);
}

const apiBase = `https://api.telegram.org/bot${BOT_TOKEN}`;

async function tgCall<T>(method: string, params: Record<string, unknown>) {
  const res = await fetch(`${apiBase}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(params),
  });
  const json = (await res.json()) as { ok: boolean; result?: T; description?: string };
  if (!json.ok) throw new Error(json.description || `Telegram API error calling ${method}`);
  return json.result as T;
}

async function getFileUrl(fileId: string) {
  const file = await tgCall<{ file_path: string }>('getFile', { file_id: fileId });
  return `https://api.telegram.org/file/bot${BOT_TOKEN}/${file.file_path}`;
}

function pickBestPhoto(photo?: TgPhotoSize[]) {
  if (!photo || photo.length === 0) return undefined;
  // Telegram orders sizes from smallest to largest (usually).
  return photo[photo.length - 1];
}

function parseMeta(raw?: string) {
  // Supports:
  // 1) "Title | Category"
  // 2) "/wallpaper Title | Category"
  // 3) "/ringtone Title | Category"
  const text = (raw || '').trim();
  const stripped = text.startsWith('/wallpaper')
    ? text.replace(/^\/wallpaper\s*/i, '')
    : text.startsWith('/ringtone')
      ? text.replace(/^\/ringtone\s*/i, '')
      : text;

  if (!stripped) return { title: 'Untitled', category: 'Bible Verses', command: undefined as undefined | 'wallpaper' | 'ringtone' };
  const [left, right] = stripped.split('|').map((s) => s.trim());
  return {
    title: left && left.length > 0 ? left : 'Untitled',
    category: right && right.length > 0 ? right : 'Bible Verses',
    command: text.startsWith('/ringtone') ? ('ringtone' as const) : text.startsWith('/wallpaper') ? ('wallpaper' as const) : undefined,
  };
}

function isAudioDocument(doc?: TgDocument) {
  if (!doc) return false;
  if (doc.mime_type?.startsWith('audio/')) return true;
  const name = doc.file_name?.toLowerCase() || '';
  return name.endsWith('.mp3') || name.endsWith('.m4a') || name.endsWith('.wav') || name.endsWith('.ogg');
}

async function main() {
  const offsetFile = path.resolve(process.cwd(), '.telegram-offset.json');
  let offset: number | undefined;
  try {
    const raw = await fs.readFile(offsetFile, 'utf8');
    offset = JSON.parse(raw).offset;
  } catch {
    offset = undefined;
  }

  const updates = await tgCall<TgUpdate[]>('getUpdates', {
    offset,
    timeout: 0,
    allowed_updates: ['message', 'channel_post'],
  });

  const wallpapers: Wallpaper[] = [];
  const ringtones: Ringtone[] = [];
  const seenChats = new Map<number, { type?: string; title?: string; username?: string }>();

  for (const upd of updates) {
    const msg = upd.message ?? upd.channel_post;
    if (!msg) continue;
    if (!seenChats.has(msg.chat.id)) {
      seenChats.set(msg.chat.id, {
        type: msg.chat.type,
        title: msg.chat.title,
        username: msg.chat.username,
      });
    }
    if (ADMIN_CHAT_ID && msg.chat.id !== ADMIN_CHAT_ID) continue;

    const meta = parseMeta(msg.caption ?? msg.text);

    const bestPhoto = pickBestPhoto(msg.photo);
    if (bestPhoto) {
      if (meta.command && meta.command !== 'wallpaper') continue;
      const url = await getFileUrl(bestPhoto.file_id);
      wallpapers.unshift({
        id: `tg_${bestPhoto.file_id}`,
        title: meta.title,
        category: meta.category,
        url,
      });
      continue;
    }

    if (msg.audio) {
      if (meta.command && meta.command !== 'ringtone') continue;
      const url = await getFileUrl(msg.audio.file_id);
      ringtones.unshift({
        id: `tg_${msg.audio.file_id}`,
        title: meta.title || msg.audio.title || 'Ringtone',
        artist: msg.audio.performer || 'Telegram',
        duration: msg.audio.duration ? `${Math.floor(msg.audio.duration / 60)}:${String(msg.audio.duration % 60).padStart(2, '0')}` : '—',
        url,
        category: meta.category || 'Worship',
        coverUrl: 'https://picsum.photos/seed/tg-audio/300/300',
      });
      continue;
    }

    if (isAudioDocument(msg.document)) {
      if (meta.command && meta.command !== 'ringtone') continue;
      const url = await getFileUrl(msg.document!.file_id);
      ringtones.unshift({
        id: `tg_${msg.document!.file_id}`,
        title: meta.title || msg.document?.file_name || 'Ringtone',
        artist: 'Telegram',
        duration: '—',
        url,
        category: meta.category || 'Worship',
        coverUrl: 'https://picsum.photos/seed/tg-doc-audio/300/300',
      });
      continue;
    }
  }

  const nextOffset = updates.length > 0 ? updates[updates.length - 1].update_id + 1 : offset;
  await fs.writeFile(offsetFile, JSON.stringify({ offset: nextOffset ?? 0 }, null, 2));

  const outFile = path.resolve(process.cwd(), 'src/generated/telegramContent.ts');
  const banner = `/* eslint-disable */\n/* This file is auto-generated by scripts/telegram-sync.ts */\n`;
  const content =
    banner +
    `import type { Wallpaper, Ringtone } from '../types';\n\n` +
    `export const TELEGRAM_WALLPAPERS: Wallpaper[] = ${JSON.stringify(wallpapers, null, 2)};\n\n` +
    `export const TELEGRAM_RINGTONES: Ringtone[] = ${JSON.stringify(ringtones, null, 2)};\n`;

  await fs.writeFile(outFile, content);

  if (!ADMIN_CHAT_ID) {
    const entries = [...seenChats.entries()];
    if (entries.length > 0) {
      console.log('\nReceived updates from these chat(s):');
      for (const [id, meta] of entries) {
        const parts = [
          meta.type ? `type=${meta.type}` : undefined,
          meta.title ? `title=${JSON.stringify(meta.title)}` : undefined,
          meta.username ? `@${meta.username}` : undefined,
        ].filter(Boolean);
        console.log(`- chat_id=${id}${parts.length ? ` (${parts.join(', ')})` : ''}`);
      }
      console.log('\nTip: set TELEGRAM_ADMIN_CHAT_ID to one of the chat_id values above to lock uploads to only your chat/channel.');
    }
  }

  console.log(`Synced ${wallpapers.length} wallpapers and ${ringtones.length} ringtones from Telegram.`);
  console.log(`Wrote ${path.relative(process.cwd(), outFile)}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

