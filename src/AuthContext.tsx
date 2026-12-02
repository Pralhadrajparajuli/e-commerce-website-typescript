import { createContext, useContext, useState } from "react";
import type { PropsWithChildren } from "react";
import type { AuthResult, User } from "./types";

interface RegisteredUser extends User {
  password: string;
}

interface AuthContextValue {
  user: User | null;
  login: (email: string, password: string) => AuthResult;
  register: (name: string, email: string, password: string) => AuthResult;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider = ({ children }: PropsWithChildren) => {
  // Check if user is already logged in
  const [user, setUser] = useState<User | null>(() => {
    const savedUser = localStorage.getItem("user");

    return savedUser ? (JSON.parse(savedUser) as User) : null;
  });

  // Register
  const register = (
    name: string,
    email: string,
    password: string,
  ): AuthResult => {
    const existingUser = localStorage.getItem("registeredUser");

    if (existingUser) {
      const userData = JSON.parse(existingUser) as RegisteredUser;

      if (userData.email === email) {
        return {
          success: false,
          message: "An account with this email already exists.",
        };
      }
    }

    const newUser: RegisteredUser = {
      name,
      email,
      password,
      address: "",
    };

    // Save registered user
    localStorage.setItem("registeredUser", JSON.stringify(newUser));

    // Automatically log in after registration
    const loggedInUser = {
      name,
      email,
      address: "",
    };

    localStorage.setItem("user", JSON.stringify(loggedInUser));

    setUser(loggedInUser);

    return {
      success: true,
    };
  };

  // Login
  const login = (email: string, password: string): AuthResult => {
    const savedUser = localStorage.getItem("registeredUser");

    if (!savedUser) {
      return {
        success: false,
        message: "No account found. Please register first.",
      };
    }

    const userData = JSON.parse(savedUser) as RegisteredUser;

    if (userData.email === email && userData.password === password) {
      const loggedInUser = {
        name: userData.name,
        email: userData.email,
        address: userData.address || "",
      };

      localStorage.setItem("user", JSON.stringify(loggedInUser));

      setUser(loggedInUser);

      return {
        success: true,
      };
    }

    return {
      success: false,
      message: "Invalid email or password.",
    };
  };

  // Logout
  const logout = () => {
    // Only remove the current login session
    // registeredUser stays saved
    localStorage.removeItem("user");

    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        register,
        logout,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook
export const useAuth = () => {
  return useContext(AuthContext)!;
};
