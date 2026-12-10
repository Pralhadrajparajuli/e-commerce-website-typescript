export interface AdminUser {
  id: number;
  name: string;
  email: string;
  address: string;
}

const API_URL = "http://localhost:5001/api/admin";

const getErrorMessage = (data: unknown): string | undefined =>
  typeof data === "object" &&
  data !== null &&
  "message" in data &&
  typeof data.message === "string"
    ? data.message
    : undefined;

export const getRegisteredUsers = async (): Promise<AdminUser[]> => {
  const token = localStorage.getItem("token");
  if (!token) {
    throw new Error("Sign in with the configured admin account to view users.");
  }

  const response = await fetch(`${API_URL}/users`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data: unknown = await response.json();

  if (!response.ok) {
    throw new Error(getErrorMessage(data) || "Failed to load registered users.");
  }
  if (
    !Array.isArray(data) ||
    !data.every(
      (user): user is AdminUser =>
        typeof user === "object" &&
        user !== null &&
        typeof user.id === "number" &&
        typeof user.name === "string" &&
        typeof user.email === "string" &&
        typeof user.address === "string",
    )
  ) {
    throw new Error("The server returned an invalid user list.");
  }

  return data;
};
