export function dashboardPath(role) {
  if (role === "patient") {
    return "/patient";
  }
  if (role === "doctor") {
    return "/doctor";
  }
  return "/login";
}
