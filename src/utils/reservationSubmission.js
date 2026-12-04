// Keep one key for a retry of the same payload. A changed submission gets its own key.
export function reservationSubmission(previous, payload, createKey = () => crypto.randomUUID()) {
  return previous?.payload === payload ? previous : { payload, key: createKey() };
}
