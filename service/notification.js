import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";
import { Platform } from "react-native";

const API_TOKEN = "https://sidney-espace.sidneyespace.com/api/enregistrer-token.php";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export async function enregistrerTokenPush(matricule) {
  try {
    if (!matricule) {
      console.log("enregistrerTokenPush : matricule manquant.");
      return null;
    }

    if (!Device.isDevice) {
      console.log("Utilise un véritable téléphone Android.");
      return null;
    }

    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();

    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } =
        await Notifications.requestPermissionsAsync();

      finalStatus = status;
    }

    if (finalStatus !== "granted") {
      console.log("Permission de notification refusée.");
      return null;
    }

    // ─── PROJECT ID : 3 sources possibles ───
    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId
      ?? Constants.easConfig?.projectId
      ?? Constants.expoConfig?.extra?.projectId;

    console.log("Project ID trouvé :", projectId);

    if (!projectId) {
      throw new Error("Project ID EAS introuvable.");
    }

    const token = await Notifications.getExpoPushTokenAsync({
      projectId,
    });

    console.log("================================");
    console.log("EXPO PUSH TOKEN :", token.data);
    console.log("================================");

    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "Notifications",
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        sound: "default",
      });
    }

    const reponse = await fetch(API_TOKEN, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        matricule: matricule,
        token: token.data,
      }),
    });

    const resultat = await reponse.json();
    console.log("Enregistrement token :", resultat);

    if (!resultat.success) {
      console.log("Échec enregistrement token :", resultat.message);
      return null;
    }

    return token.data;
  } catch (error) {
    console.log("Erreur récupération token :", error);
    return null;
  }
}