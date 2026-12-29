/**
 * Event feedback: store "what drew you to this event?" for interest refinement.
 * Firestore collection "eventFeedback": { userId, eventId, tags[], createdAt }.
 * Rules: user can create own (userId == request.auth.uid).
 */
import { collection, addDoc } from 'firebase/firestore';
import { db } from './firebase';
import { isDemoMode } from './demoStore';

const EVENT_FEEDBACK_COLLECTION = 'eventFeedback';

export interface CreateEventFeedbackParams {
  userId: string;
  eventId: string;
  tags: string[];
}

/** Create event feedback. Caller must be the authenticated user (enforced by Firestore rules). */
export async function createEventFeedback(params: CreateEventFeedbackParams): Promise<string> {
  if (isDemoMode) return 'demo';
  const { userId, eventId, tags } = params;
  const ref = await addDoc(collection(db, EVENT_FEEDBACK_COLLECTION), {
    userId,
    eventId,
    tags: tags || [],
    createdAt: Date.now(),
  });
  return ref.id;
}
