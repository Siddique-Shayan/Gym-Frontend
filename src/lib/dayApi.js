import { api } from "./api";

const strip = ({ _key, _id, ...rest }) => rest; // eslint-disable-line no-unused-vars

// Serialize a day for PUT /days/:date
export function toPayload(d) {
  return {
    dayTypes: d.dayTypes || [],
    exercises: (d.exercises || []).map(strip),
    cardio: (d.cardio || []).map(strip),
    bodyWeight: d.bodyWeight === "" || d.bodyWeight === undefined ? null : d.bodyWeight,
    notes: d.notes || "",
    clockIn: d.clockIn || null,
    clockOut: d.clockOut || null,
  };
}

// Read-modify-write a single day (used outside the day editor: dashboard clock-in, weight log)
export async function patchDay(date, patch) {
  const day = (await api(`/days/${date}`)) || {};
  return api(`/days/${date}`, { method: "PUT", body: toPayload({ ...day, ...patch }) });
}
