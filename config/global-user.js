import React, {
  createContext,
  useContext,
  useState,
  useEffect
} from "react";

import AsyncStorage from "@react-native-async-storage/async-storage";

const GlobalContext = createContext(null);

export function GlobalProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Récupérer l'utilisateur enregistré au démarrage
  useEffect(() => {
    const loadUser = async () => {
      try {
        const savedUser = await AsyncStorage.getItem("globalUser");

        if (savedUser) {
          setUser(JSON.parse(savedUser));
        }
      } catch (error) {
        console.log("Erreur récupération utilisateur :", error);
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, []);

  // Enregistrer l'utilisateur après connexion
  const login = async (userData) => {
    try {
      await AsyncStorage.setItem(
        "globalUser",
        JSON.stringify(userData)
      );

      setUser(userData);
    } catch (error) {
      console.log("Erreur enregistrement utilisateur :", error);
      throw error;
    }
  };

  // Déconnexion
  const logout = async () => {
    try {
      await AsyncStorage.removeItem("globalUser");
      setUser(null);
    } catch (error) {
      console.log("Erreur déconnexion :", error);
      throw error;
    }
  };

  return (
    <GlobalContext.Provider
      value={{
        user,
        setUser,
        login,
        logout,
        loading,
        isConnected: !!user
      }}
    >
      {children}
    </GlobalContext.Provider>
  );
}

// Hook utilisable dans toutes les pages
export function useGlobalUser() {
  const context = useContext(GlobalContext);

  if (!context) {
    throw new Error(
      "useGlobalUser doit être utilisé dans GlobalProvider"
    );
  }

  return context;
}