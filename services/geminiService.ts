import { GoogleGenAI } from '@google/genai';
import type { Event } from '../types';
import { eventsForInterests, searchEvents } from '../lib/search';

const MODEL = (import.meta.env.VITE_GEMINI_MODEL as string | undefined) || 'gemini-flash-latest';

function getApiKey(): string | undefined {
  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_GEMINI_API_KEY) {
    return import.meta.env.VITE_GEMINI_API_KEY as string;
  }
  return undefined;
}

/** True when an AI key is set. Without one, the same features use plain matching. */
export const hasAi = () => Boolean(getApiKey());

function getClient(): GoogleGenAI | null {
  const apiKey = getApiKey();
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
}

export const getPersonalizedRecommendation = async (
  interests: string[],
  neighborhood: string
): Promise<string> => {
  const fallback =
    `A few things coming up in Seattle, starting with ${neighborhood} and what you like: ${interests.join(', ') || 'a bit of everything'}.`;
  const ai = getClient();
  if (!ai) return fallback;

  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: `You are a Seattle weekend concierge. Given these interests: ${interests.join(', ')} and neighborhood: ${neighborhood}, write exactly one short, punchy personalized weekend recommendation (1-2 sentences). Be specific to Seattle and the user's interests. No quotes or preamble—output only the recommendation text.`,
    });
    const text = response.text?.trim();
    return text && text.length > 0 ? text : fallback;
  } catch {
    return fallback;
  }
};

export const getRecommendedEvents = async (
  interests: string[],
  events: Event[],
  limit: number = 6
): Promise<Event[]> => {
  if (events.length === 0 || interests.length === 0) return [];
  const matches = eventsForInterests(interests, events).slice(0, limit);
  const ai = getClient();
  if (!ai) return matches;

  const eventList = events
    .map(
      (e) =>
        `id: ${e.id} | ${e.title} | ${e.description.slice(0, 120)} | ${e.neighborhood} | ${e.category}`
    )
    .join('\n');

  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: `You have a list of events. User interests: ${interests.join(', ')}.
Events (one per line):
${eventList}

Reply with ONLY a comma-separated list of event IDs, ordered by relevance to the user's interests (most relevant first). Use only IDs that appear in the list. Example: 2,5,1,3`,
    });
    const text = response.text?.trim();
    const ids = text
      .replace(/[\s\n]/g, '')
      .split(',')
      .map((id) => id.trim())
      .filter(Boolean);
    const byId = new Map(events.map((e) => [e.id, e]));
    const ordered: Event[] = [];
    for (const id of ids) {
      const event = byId.get(id);
      if (event) ordered.push(event);
    }
    for (const e of events) {
      if (!ordered.includes(e)) ordered.push(e);
    }
    return ordered.slice(0, limit);
  } catch {
    return matches;
  }
};

export interface DiscoverQueryResult {
  reply: string;
  eventIds: string[];
}

export const findEventsByQuery = async (
  query: string,
  events: Event[]
): Promise<DiscoverQueryResult> => {
  const matches = searchEvents(query, events).slice(0, 8);
  const fallback: DiscoverQueryResult = matches.length
    ? { reply: `Here is what matches “${query}”.`, eventIds: matches.map((e) => e.id) }
    : { reply: 'Nothing matches that. Try a neighborhood, a day, or a kind of event.', eventIds: [] };
  if (events.length === 0) return fallback;
  const ai = getClient();
  if (!ai) return fallback;

  const eventList = events
    .map(
      (e) =>
        `id: ${e.id} | ${e.title} | ${e.description} | ${e.neighborhood} | ${e.date} | ${e.time} | ${e.category}`
    )
    .join('\n');

  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: `You are a Seattle event finder. The user asked: "${query}"

Available events (one per line):
${eventList}

Reply in two parts separated by a single line that says "---IDS---":
1. A short, friendly reply (1-2 sentences) suggesting what you found.
2. After "---IDS---", a comma-separated list of event IDs that match the request (most relevant first). Use only IDs from the list. If none match well, return no IDs after the separator.`,
    });
    const text = response.text?.trim() ?? '';
    const [replyPart, idsPart] = text.split('---IDS---').map((s) => s.trim());
    const reply = replyPart && replyPart.length > 0 ? replyPart : fallback.reply;
    const rawIds = (idsPart ?? '')
      .replace(/[\s\n]/g, '')
      .split(',')
      .map((id) => id.trim())
      .filter(Boolean);
    const validIds = rawIds.filter((id) =>
      events.some((e) => e.id === id)
    );
    return { reply, eventIds: validIds };
  } catch {
    return fallback;
  }
}
