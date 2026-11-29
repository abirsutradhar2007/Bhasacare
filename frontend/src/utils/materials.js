function dateFromValue(value) {
  if (value instanceof Date) {
    return value;
  } else if (typeof value === "number" || typeof value === "string") {
    return new Date(value);
  } else if (value && typeof value === "object") {
    const seconds = value._seconds ?? value.seconds;
    const nanoseconds = value._nanoseconds ?? value.nanoseconds ?? 0;
    if (typeof seconds === "number") {
      return new Date(seconds * 1000 + nanoseconds / 1_000_000);
    }
  }

  return null;
}

export function timestampMillis(value) {
  const date = dateFromValue(value);
  return date && !Number.isNaN(date.getTime()) ? date.getTime() : 0;
}

export function sortMaterialsNewestFirst(materials) {
  return [...materials].sort(
    (left, right) => timestampMillis(right.createdAt) - timestampMillis(left.createdAt),
  );
}

export function formatDate(value) {
  const date = dateFromValue(value);

  if (!date || Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function doctorLabel(material) {
  return material?.doctor?.name ||
    material?.doctorName ||
    material?.doctorPublicId ||
    "Doctor ID unavailable";
}
