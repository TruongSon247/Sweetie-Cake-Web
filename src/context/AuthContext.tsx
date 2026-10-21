"use client";

import React, { createContext, useContext } from "react";
import { SessionProvider, useSession, signOut } from "next-auth/react";
import { UserProfile } from "@/lib/types";

interface AuthContextType {
  user: UserProfile | null;
  role: "customer" | "admin";
  isAuthenticated: boolean;
  isLoading: boolean;
  loginAsCustomer: () => Promise<void>;
  loginAsAdmin: () => Promise<void>;
  toggleRole: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function AuthInternalProvider({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();

  const role: "customer" | "admin" =
    session?.user?.role === "ADMIN" ? "admin" : "customer";
  const isAuthenticated = status === "authenticated";
  const isLoading = status === "loading";

  const user: UserProfile | null = session?.user
    ? {
        id: session.user.id || "usr-current",
        name: session.user.name || "Khách Hàng Sweetie",
        email: session.user.email || "",
        phone: session.user.phone || "0912345678",
        role: role,
        savedAddresses: [
          {
            id: "addr-01",
            label: "Nhà riêng",
            fullName: session.user.name || "Khách Hàng Sweetie",
            phone: session.user.phone || "0912345678",
            address: "128 Đường Lê Lợi, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh",
            isDefault: true,
          },
        ],
      }
    : null;

  const loginAsCustomer = async () => {
    window.location.href = "/auth/login?role=customer";
  };

  const loginAsAdmin = async () => {
    window.location.href = "/auth/login?role=admin";
  };

  const toggleRole = async () => {
    if (role === "admin") {
      await signOut({ callbackUrl: "/auth/login?role=customer" });
    } else {
      window.location.href = "/auth/login?role=admin";
    }
  };

  const logout = async () => {
    await signOut({ callbackUrl: "/" });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        isAuthenticated,
        isLoading,
        loginAsCustomer,
        loginAsAdmin,
        toggleRole,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <AuthInternalProvider>{children}</AuthInternalProvider>
    </SessionProvider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
