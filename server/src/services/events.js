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

export function emit(name, payload) {
  // Fire-and-forget: listeners must never break the request that triggered them.
  setImmediate(() => events.emit(name, payload));
  events.emit('*', name, payload);
}
