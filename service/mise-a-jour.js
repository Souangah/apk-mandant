import * as Updates from "expo-updates";
import { Alert } from "react-native";

export async function verifierMiseAJour() {
  if (__DEV__) {
    return;
  }

  try {
    const resultat = await Updates.checkForUpdateAsync();

    if (!resultat.isAvailable) {
      return;
    }

    await Updates.fetchUpdateAsync();

    Alert.alert(
      "Mise à jour disponible",
      "Une nouvelle version a été téléchargée. Redémarrer l'application pour l'appliquer ?",
      [
        {
          text: "Plus tard",
          style: "cancel"
        },
        {
          text: "Redémarrer",
          onPress: async () => {
            await Updates.reloadAsync();
          }
        }
      ]
    );
  } catch (e) {
    console.log("Erreur mise à jour :", e);
  }
}