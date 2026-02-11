const MAX_EVENTS = 200;
const events = [];

export function logEvent({ service, type, title, message }) {
  const event = {
    id: Date.now() + '-' + Math.random().toString(36).slice(2, 8),
    service,
    type,
    title,
    message,
    timestamp: new Date().toISOString()
  };
  events.unshift(event);
  if (events.length > MAX_EVENTS) events.length = MAX_EVENTS;
  return event;
}

export function getEvents(filters = {}) {
  let result = events;
  if (filters.service) {
    result = result.filter(e => e.service === filters.service);
  }
  if (filters.type) {
    result = result.filter(e => e.type === filters.type);
  }
  const limit = filters.limit || 50;
  return result.slice(0, limit);
}
