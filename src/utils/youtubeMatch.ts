export interface YouTubeSearchItem {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnail: string;
  durationSec: number;
  publishedText: string;
}

export function normalizeMatchText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '') // strip Arabic diacritics
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function pickClosestYouTubeMatch(
  items: YouTubeSearchItem[],
  song: string,
  artist: string,
  mode: 'artist-latest' | 'song'
): YouTubeSearchItem {
  if (items.length <= 1 || mode === 'artist-latest') return items[0];
  const nSong = normalizeMatchText(song);
  const nArtist = normalizeMatchText(artist);
  const queryTokens = `${nSong} ${nArtist}`.split(' ').filter((w) => w.length > 1);

  let best = items[0];
  let bestScore = -Infinity;

  items.forEach((item, idx) => {
    const nTitle = normalizeMatchText(item.title);
    const nChannel = normalizeMatchText(item.channelTitle);
    const combined = `${nTitle} ${nChannel}`;
    let score = (items.length - idx) * 2;
    if (nSong && nTitle.includes(nSong)) score += 30;
    if (nArtist && (nTitle.includes(nArtist) || nChannel.includes(nArtist))) score += 18;
    for (const tok of queryTokens) {
      if (combined.includes(tok)) score += 6;
    }
    if (/\b(official|audio|music video|lyric|اغنية|كليب|حصريا)\b/i.test(item.title)) {
      score += 5;
    }
    if (/\b(reaction|review|interview|podcast|tutorial|karaoke|رياكشن|ردة فعل|لقاء|مقابلة)\b/i.test(item.title)) {
      score -= 20;
    }
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  });

  return best;
}

export function parsePlayChatCommand(message: string): string | null {
  const trimmed = message.trim();
  const match = trimmed.match(/^!(?:تشغيل|تشغل|شغل|play)\s+(.+)$/i);
  if (!match?.[1]) return null;
  const query = match[1].trim().slice(0, 140);
  return query.length >= 2 ? query : null;
}
