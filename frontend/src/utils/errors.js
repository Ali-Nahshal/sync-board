const asText = (value) => {
  if (typeof value === "string" && value.trim()) return value;
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return null;
};

const nestedMessage = (value) => {
  if (!value || typeof value !== "object") return null;
  return asText(value.message) ?? asText(value.code);
};

export const toErrorMessage = (error, fallback = "Something went wrong") => {
  const data = error?.response?.data;

  const candidates = [
    data?.error,
    data?.message,
    data,
    error?.message,
    error,
  ];

  for (const candidate of candidates) {
    const text = asText(candidate) ?? nestedMessage(candidate);
    if (text) return text;
  }

  return fallback;
};
