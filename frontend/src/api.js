// One helper for every backend call. It adds the login token automatically.
//   const patients = await api("/staff/patients");
//   await api("/staff/patients", { method: "POST", body: { name: "Ravi" } });
export async function api(path, options = {}) {
  const token = localStorage.getItem("token");

  const res = await fetch("/api" + path, {
    method: options.method || "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  // token missing / expired -> back to login
  if (res.status === 401 && !path.startsWith("/auth")) {
    localStorage.clear();
    window.location.href = "/login";
    throw new Error("Session expired");
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Request failed");
  return data;
}
