import { Platform } from "react-native";
import * as LocalAuthentication from "expo-local-authentication";
import * as SecureStore from "expo-secure-store";

const CLE_IDENTIFIANTS = "sidney_identifiants";
const CLE_BIOMETRIE_ACTIVE = "sidney_biometrie_active";

// La biométrie et SecureStore n'existent pas sur web
const EST_WEB = Platform.OS === "web";

// ─── 1. Le téléphone a-t-il un capteur biométrique ? ───
export const appareilCompatible = async () => {
  if (EST_WEB) {
    return false;
  }
  const compatible = await LocalAuthentication.hasHardwareAsync();
  return compatible;
};

// ─── 2. L'utilisateur a-t-il enregistré une empreinte / visage ? ───
export const biometrieEnregistree = async () => {
  if (EST_WEB) {
    return false;
  }
  const enregistree = await LocalAuthentication.isEnrolledAsync();
  return enregistree;
};

// ─── 3. La biométrie est-elle activée dans l'app ? ───
export const biometrieActivee = async () => {
  if (EST_WEB) {
    return false;
  }
  const valeur = await SecureStore.getItemAsync(CLE_BIOMETRIE_ACTIVE);
  return valeur === "1";
};

// ─── 4. Activer la biométrie après 1ère connexion réussie ───
// On enregistre téléphone + mdp TELS QUELS, sans enlever les 0
export const activerBiometrie = async (telephone, mdp) => {
  if (EST_WEB) {
    return;
  }
  await SecureStore.setItemAsync(
    CLE_IDENTIFIANTS,
    JSON.stringify({ telephone, mdp })
  );
  await SecureStore.setItemAsync(CLE_BIOMETRIE_ACTIVE, "1");
};

// ─── 5. Désactiver la biométrie (à appeler quand le mdp change) ───
export const desactiverBiometrie = async () => {
  if (EST_WEB) {
    return;
  }
  await SecureStore.deleteItemAsync(CLE_IDENTIFIANTS);
  await SecureStore.setItemAsync(CLE_BIOMETRIE_ACTIVE, "0");
};

// ─── 6. Demander l'empreinte / le visage + récupérer les identifiants ───
export const connexionBiometrie = async () => {
  if (EST_WEB) {
    return { success: false, message: "La biométrie n'est pas disponible sur le web." };
  }

  const compatible = await appareilCompatible();
  if (!compatible) {
    return { success: false, message: "Cet appareil n'a pas de capteur biométrique." };
  }

  const enregistree = await biometrieEnregistree();
  if (!enregistree) {
    return { success: false, message: "Aucune empreinte / visage enregistré sur ce téléphone." };
  }

  // Popup système : empreinte ou Face ID
  const resultat = await LocalAuthentication.authenticateAsync({
    promptMessage: "Connecte-toi avec ton empreinte ou ton visage",
    cancelLabel: "Annuler",
    fallbackLabel: "Utiliser le mot de passe",
    disableDeviceFallback: false
  });

  if (!resultat.success) {
    return { success: false, message: "Authentification annulée." };
  }

  // Empreinte OK -> on récupère téléphone + mdp enregistrés
  const stocke = await SecureStore.getItemAsync(CLE_IDENTIFIANTS);
  if (!stocke) {
    return { success: false, message: "Aucun identifiant enregistré." };
  }

  const identifiants = JSON.parse(stocke);
  return { success: true, ...identifiants };
};