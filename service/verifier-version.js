import Constants from "expo-constants";

const API_VERSION = "https://sidney-espace.sidneyespace.com/api/version.php";

// Compare "1.0.0" et "1.0.1" : retourne -1, 0 ou 1
const comparerVersions = (versionA, versionB) => {
  const partiesA = String(versionA || "0.0.0").split(".").map(Number);
  const partiesB = String(versionB || "0.0.0").split(".").map(Number);

  for (let i = 0; i < 3; i++) {
    const a = partiesA[i] || 0;
    const b = partiesB[i] || 0;
    if (a < b) return -1;
    if (a > b) return 1;
  }
  return 0;
};

export async function verifierVersion() {
  try {
    const versionInstallee = Constants.expoConfig?.version || "1.0.0";

    const reponse = await fetch(API_VERSION);
    const data = await reponse.json();

    if (!data.success) {
      return { bloquee: false };
    }

    // Mise à jour demandée si la version installée
    // est inférieure à la nouvelle_version publiée sur le web
    const miseAJourDisponible =
      comparerVersions(versionInstallee, data.nouvelle_version) < 0;

    return {
      bloquee: miseAJourDisponible,
      versionInstallee: versionInstallee,
      ancienneVersion: data.ancienne_version,
      versionDerniere: data.nouvelle_version,
      lienAndroid: data.lien_apk,
      message:
        data.description ||
        "Une nouvelle version de SIDNEY ESPACE est disponible. Veuillez mettre à jour l'application pour continuer."
    };
  } catch (e) {
    console.log("Erreur vérification version :", e);
    return { bloquee: false };
  }
}