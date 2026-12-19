import { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { telechargerEtInstallerApk } from "../../service/telecharger-mise-a-jour";

export default function EcranMiseAJourObligatoire({ version }) {
  const [telechargement, setTelechargement] = useState(false);
  const [pourcentage, setPourcentage] = useState(0);
  const [erreurTelechargement, setErreurTelechargement] = useState("");

  // ─── Téléchargement de l'APK directement dans l'app ───
  const lancerTelechargement = async () => {
    try {
      setTelechargement(true);
      setPourcentage(0);
      setErreurTelechargement("");

      await telechargerEtInstallerApk(
        version.lienAndroid,
        (valeur) => setPourcentage(valeur)
      );
    } catch (e) {
      console.log("Erreur téléchargement mise à jour :", e);
      setErreurTelechargement(
        "Le téléchargement a échoué. Vérifiez votre connexion et réessayez."
      );
    } finally {
      setTelechargement(false);
    }
  };

  return (
    <View
      style={styles.ecranBloque}
    >
      <View
        style={styles.iconeBloque}
      >
        <Ionicons
          name="cloud-download-outline"
          size={34}
          color="#0A2A5E"
        />
      </View>
      <Text
        style={styles.titreBloque}
      >
        Mise à jour requise
      </Text>
      <Text
        style={styles.messageBloque}
      >
        {version.message}
      </Text>
      <Text
        style={styles.versionBloque}
      >
        Votre version : {version.versionInstallee} • Nouvelle version : {version.versionDerniere}
      </Text>
      <TouchableOpacity
        style={styles.boutonBloque}
        activeOpacity={0.8}
        disabled={telechargement}
        onPress={lancerTelechargement}
      >
        <Ionicons
          name="download-outline"
          size={16}
          color="#FFFFFF"
        />
        <Text
          style={styles.boutonBloqueText}
        >
          {telechargement
            ? "Téléchargement... " + pourcentage + "%"
            : "Télécharger la mise à jour"}
        </Text>
      </TouchableOpacity>
      {erreurTelechargement ? (
        <Text
          style={styles.erreurBloque}
        >
          {erreurTelechargement}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  ecranBloque: {
    flex: 1,
    backgroundColor: "#F2F4F7",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28
  },
  iconeBloque: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#FDF3DD",
    alignItems: "center",
    justifyContent: "center"
  },
  titreBloque: {
    fontSize: 17,
    fontWeight: "900",
    color: "#0A2A5E",
    marginTop: 16,
    textAlign: "center"
  },
  messageBloque: {
    fontSize: 12.5,
    color: "#8A94A6",
    marginTop: 8,
    textAlign: "center",
    lineHeight: 18
  },
  versionBloque: {
    fontSize: 11,
    fontWeight: "700",
    color: "#0A2A5E",
    marginTop: 12
  },
  boutonBloque: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    backgroundColor: "#0A2A5E",
    borderRadius: 11,
    paddingVertical: 12,
    paddingHorizontal: 20,
    marginTop: 20
  },
  boutonBloqueText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800"
  },
  erreurBloque: {
    fontSize: 11.5,
    color: "#C0392B",
    marginTop: 12,
    textAlign: "center"
  }
});