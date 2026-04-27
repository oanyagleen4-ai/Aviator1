import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetMe,
  getGetMeQueryKey,
  getGetBalanceQueryKey,
  getListTransactionsQueryKey,
  getListBetsQueryKey,
} from "@workspace/api-client-react";

export interface AuthUser {
  id: number;
  phone: string;
  balance: number;
  isAdmin: boolean;
  createdAt: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [enabled, setEnabled] = useState(true);

  const meQuery = useGetMe<AuthUser, { status?: number }>({
    query: {
      queryKey: getGetMeQueryKey(),
      enabled,
      retry: false,
      refetchOnWindowFocus: false,
    },
  });

  const isUnauthorized =
    !!meQuery.error && (meQuery.error as { status?: number }).status === 401;

  useEffect(() => {
    if (isUnauthorized) {
      setEnabled(false);
    }
  }, [isUnauthorized]);

  const user = (isUnauthorized ? null : meQuery.data) ?? null;

  const refresh = async () => {
    setEnabled(true);
    await queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
    await queryClient.invalidateQueries({ queryKey: getGetBalanceQueryKey() });
    await queryClient.invalidateQueries({
      queryKey: getListTransactionsQueryKey(),
    });
    await queryClient.invalidateQueries({ queryKey: getListBetsQueryKey() });
  };

  const logout = async () => {
    await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "include",
    });
    queryClient.clear();
    setEnabled(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading: meQuery.isLoading && enabled,
        refresh,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
