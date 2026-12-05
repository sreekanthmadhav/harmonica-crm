import { EventEmitter } from 'node:events';

/**
 * In-process domain event bus. Routes emit events such as 'lead.created';
 * the automation engine (and anything else, e.g. a future webhook-out or
 * analytics adapter) subscribes. Swap for a queue (BullMQ, SQS...) when
 * running more than one API instance.
 */
class DomainEvents extends EventEmitter {}
export const events = new DomainEvents();
events.setMaxListeners(50);

/**
 * Work started by listeners after the response is sent. A long-running server ignores this;
 * on serverless hosting (Vercel) the request handler waits for it before the function is frozen.
 */
export const pending = new Set();
export function track(promise) {
  pending.add(promise);
  promise.finally(() => pending.delete(promise));
  return promise;
}
export async function settle() {
  // Listeners start on the next turn of the event loop (setImmediate in emit).
  await new Promise((r) => setImmediate(r));
  while (pending.size) await Promise.allSettled([...pending]);
}

export function emit(name, payload) {
  // Fire-and-forget: listeners must never break the request that triggered them.
  setImmediate(() => events.emit(name, payload));
  events.emit('*', name, payload);
}
