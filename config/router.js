import { useEffect, useState } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import Connexion from "../screens/users/connexion";
import BottomTab from "./BottomTab";
import Begin from "../screens/users/begin";
import Versement from "../screens/revenus/versement";
import DetailMandat from "../screens/mandats/detail-mandat";
import NouvelleReclamation from "../screens/reclamations/nouvelle-reclamation";
import ListeNotification from "../service/liste-notification";
import MesInformations from "../screens/users/MesInformations";
import ModifierMotDePasse from "../screens/users/ModifierMotDePasse";
import FacturesEnAttente from "../screens/documents/FacturesEnAttente";
import FacturesValidees from "../screens/documents/FacturesValidees";
import FinBailEnAttente from "../screens/documents/FinBailEnAttente";
import AideSupport from "../screens/users/AideSupport";
import ListeLocataire from "../screens/mandats/Locataires";
import LocauxALouer from "../screens/mandats/LocauxALouer";
import LocatairesContentieux from "../screens/mandats/LocatairesContentieux";
import ArchivesMandant from "../screens/documents/ArchivesMandant";
import BiensAVendre from "../screens/mandats/BiensAVendre";
import EcranMiseAJourObligatoire from "../screens/users/EcranMiseAJourObligatoire";
import { verifierMiseAJour } from "../service/mise-a-jour";
import { verifierVersion } from "../service/verifier-version";

const Stack = createNativeStackNavigator();

export default function Router() {
  const [versionBloquee, setVersionBloquee] = useState(null);

  // ─── Vérifications à l'ouverture de l'app ───
  useEffect(() => {
    const demarrer = async () => {
      // 1. Version APK publiée sur le web (table apk_mandant)
      const resultat = await verifierVersion();
      if (resultat.bloquee) {
        setVersionBloquee(resultat);
        return;
      }
      // 2. Sinon, mise à jour automatique EAS normale
      verifierMiseAJour();
    };
    demarrer();
  }, []);

  // ─── Version trop ancienne : écran bloquant ───
  if (versionBloquee) {
    return (
      <EcranMiseAJourObligatoire
        version={versionBloquee}
      />
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Begin"
        screenOptions={{
          headerShown: false
        }}
      >
        <Stack.Screen
          name="BottomTab"
          component={BottomTab}
        />
        <Stack.Screen
          name="Connexion"
          component={Connexion}
        />
        <Stack.Screen
          name="Begin"
          component={Begin}
        />
        <Stack.Screen
          name="Versement"
          component={Versement}
        />
        <Stack.Screen
          name="DetailMandat"
          component={DetailMandat}
        />
        <Stack.Screen
          name="NouvelleReclamation"
          component={NouvelleReclamation}
        />
        <Stack.Screen
          name="ListeNotification"
          component={ListeNotification}
        />
        <Stack.Screen
          name="MesInformations"
          component={MesInformations}
        />
        <Stack.Screen
          name="ModifierMotDePasse"
          component={ModifierMotDePasse}
        />
        <Stack.Screen
          name="FacturesEnAttente"
          component={FacturesEnAttente}
        />
        <Stack.Screen
          name="FacturesValidees"
          component={FacturesValidees}
        />
        <Stack.Screen
          name="FinBailEnAttente"
          component={FinBailEnAttente}
        />
        <Stack.Screen
          name="AideSupport"
          component={AideSupport}
        />
        <Stack.Screen
          name="Support"
          component={AideSupport}
        />
        <Stack.Screen
          name="ListeLocataire"
          component={ListeLocataire}
        />
        <Stack.Screen
          name="Locataires"
          component={ListeLocataire}
        />
        <Stack.Screen
          name="LocauxALouer"
          component={LocauxALouer}
        />
        <Stack.Screen
          name="LocatairesContentieux"
          component={LocatairesContentieux}
        />
        <Stack.Screen
          name="ArchivesMandant"
          component={ArchivesMandant}
        />
        <Stack.Screen
          name="BiensAVendre"
          component={BiensAVendre}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}