export const API_BASE_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export function apiUrl(path) {
  if (!path.startsWith("/")) path = `/${path}`;
  return `${API_BASE_URL}${path}`;
}

export async function readJsonResponse(res) {
  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return await res.json();
  }

  const text = await res.text();
  if (!res.ok) {
    // Common when frontend is deployed without VITE_API_URL and /api returns index.html
    const hint = text.startsWith("<!DOCTYPE") || text.startsWith("<html")
      ? "API returned HTML instead of JSON. Check VITE_API_URL / backend deployment."
      : text.slice(0, 200) || `Request failed (${res.status})`;
    throw new Error(hint);
  }

  // Successful non-JSON response (rare in this app)
  return text ? { message: text } : {};
}
