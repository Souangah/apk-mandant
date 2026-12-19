import * as FileSystem from "expo-file-system/legacy";
import * as IntentLauncher from "expo-intent-launcher";

// Télécharge l'APK dans l'app puis lance l'installation Android
// onProgression(pourcentage) est appelé pendant le téléchargement
export async function telechargerEtInstallerApk(lienApk, onProgression) {
  const destination = FileSystem.documentDirectory + "sidney-espace-mise-a-jour.apk";

  // Supprimer un ancien téléchargement s'il existe
  const ancien = await FileSystem.getInfoAsync(destination);
  if (ancien.exists) {
    await FileSystem.deleteAsync(destination, { idempotent: true });
  }

  const telechargement = FileSystem.createDownloadResumable(
    lienApk,
    destination,
    {},
    (progression) => {
      if (progression.totalBytesExpectedToWrite > 0 && onProgression) {
        const pourcentage = Math.round(
          (progression.totalBytesWritten / progression.totalBytesExpectedToWrite) * 100
        );
        onProgression(pourcentage);
      }
    }
  );

  const resultat = await telechargement.downloadAsync();

  if (!resultat || !resultat.uri) {
    throw new Error("Téléchargement échoué");
  }

  // Vérifier que le fichier téléchargé est bien un APK
  // et pas une page d'erreur HTML du serveur
  const infos = await FileSystem.getInfoAsync(resultat.uri);
  if (!infos.exists || infos.size < 1000000) {
    throw new Error("Fichier téléchargé invalide, vérifiez le lien de l'APK");
  }

  // Ouvrir l'installateur Android avec le fichier téléchargé
  const uriContenu = await FileSystem.getContentUriAsync(resultat.uri);

  await IntentLauncher.startActivityAsync("android.intent.action.VIEW", {
    data: uriContenu,
    flags: 1,
    type: "application/vnd.android.package-archive"
  });
}