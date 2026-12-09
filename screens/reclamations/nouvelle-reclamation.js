import React, {
  useState,
  useEffect,
  useCallback
} from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Image,
  Alert,
  KeyboardAvoidingView,
  Platform
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";

import Header from "../../config/header";
import { useGlobalUser } from "../../config/global-user";

const COLORS = {
  navy: "#0A2A5E",
  blue: "#0B5ED7",
  gold: "#D9A441",
  grey: "#8A94A6",
  light: "#F2F4F7",
  white: "#FFFFFF",
  orange: "#E67E22",
  green: "#2E7D32",
  red: "#E53935"
};

const API_MANDATS = "https://sidney-espace.sidneyespace.com/api/mandat.php";
const API_NOUVELLE = "https://sidney-espace.sidneyespace.com/api/nouvelle-reclamation.php";

// ─── NUMÉRO DU MANDAT (valeur envoyée à l'API) ───
const numeroMandat = (m) =>
  String(
    m?.numero || m?.mandat || m?.num_mandat || m?.numero_mandat || m?.code || m?.id || ""
  ).trim();

// ─── INTITULÉ DU MANDAT (texte affiché) ───
const intituleMandat = (m) =>
  String(
    m?.intitule ||
    m?.mandat_intitule ||
    m?.intitule_mandat ||
    m?.libelle ||
    m?.designation ||
    m?.nom ||
    m?.titre ||
    numeroMandat(m)
  ).trim();

// ─── Trouve le tableau de mandats quelle que soit la forme de la réponse ───
const extraireListe = (data) => {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  const cles = ["mandats", "data", "liste", "result", "records", "rows"];
  for (const c of cles) {
    if (Array.isArray(data[c])) return data[c];
  }
  return Object.values(data).find((v) => Array.isArray(v)) || [];
};

// ─── Extension réelle du fichier choisi (d'après l'URI) ───
const extensionDe = (uri, estVideo) => {
  const m = String(uri || "").split("?")[0].match(/\.([a-zA-Z0-9]+)$/);
  if (m) return m[1].toLowerCase();
  return estVideo ? "mp4" : "jpg";
};

const mimeDe = (ext, estVideo) => {
  if (estVideo) return ext === "mov" ? "video/quicktime" : "video/mp4";
  if (ext === "png") return "image/png";
  if (ext === "gif") return "image/gif";
  if (ext === "webp") return "image/webp";
  return "image/jpeg";
};

export default function NouvelleReclamation({ navigation, route }) {
  const { user } = useGlobalUser();

  // Mandat pré-sélectionné depuis Travaux
  const mandatInitial = route.params?.mandat || "";
  const mandatIntituleInitial = route.params?.mandat_intitule || "";

  const [listeMandats, setListeMandats] = useState([]);
  const [chargementMandats, setChargementMandats] = useState(true);
  const [envoi, setEnvoi] = useState(false);

  // Champs du formulaire
  const [mandat, setMandat] = useState(mandatInitial);
  const [mandatIntitule, setMandatIntitule] = useState(mandatIntituleInitial);
  const [titre, setTitre] = useState("");
  const [objet, setObjet] = useState("");
  const [preuve, setPreuve] = useState(null); // { uri, type, name }

  // Liste des mandats affichée sous le champ
  const [listeOuverte, setListeOuverte] = useState(false);

  // ─── CHARGER LES MANDATS DU MANDANT CONNECTÉ ───
  const chargerMandats = useCallback(async () => {
    if (!user?.matricule && !user?.nom_prenom) return;
    try {
      const base = `matricule=${encodeURIComponent(user?.matricule || "")}&nom_prenom=${encodeURIComponent(user?.nom_prenom || "")}`;
      const res = await fetch(`${API_MANDATS}?${base}`);
      const data = await res.json().catch(() => null);
      setListeMandats(extraireListe(data));
    } catch (e) {
      console.log("Erreur mandats :", e);
    } finally {
      setChargementMandats(false);
    }
  }, [user?.matricule, user?.nom_prenom]);

  useEffect(() => {
    chargerMandats();
  }, [chargerMandats]);

  // ─── Retrouver l'intitulé du mandat pré-sélectionné ───
  useEffect(() => {
    if (!mandat || listeMandats.length === 0) return;
    const m = listeMandats.find((x) => numeroMandat(x) === mandat);
    if (m) {
      const intitule = intituleMandat(m);
      if (intitule && intitule !== mandatIntitule) setMandatIntitule(intitule);
    }
  }, [listeMandats, mandat]); // eslint-disable-line react-hooks/exhaustive-deps

  const choisirMandat = (m) => {
    setMandat(numeroMandat(m));
    setMandatIntitule(intituleMandat(m));
    setListeOuverte(false);
  };

  // ─── CHOISIR PREUVE (galerie / caméra) ───
  const choisirPreuve = () => {
    Alert.alert(
      "Preuve",
      "Ajouter une photo ou une vidéo ?",
      [
        { text: "Galerie", onPress: () => ouvrirGalerie() },
        { text: "Caméra", onPress: () => ouvrirCamera() },
        { text: "Annuler", style: "cancel" }
      ]
    );
  };

  const garderPreuve = (res) => {
    if (!res.canceled && res.assets?.[0]) {
      const a = res.assets[0];
      const estVideo = a.type === "video";
      const ext = extensionDe(a.uri, estVideo);
      setPreuve({
        uri: a.uri,
        type: mimeDe(ext, estVideo),
        // Le nom envoyé a une extension valide pour le serveur
        name: `preuve.${ext}`
      });
    }
  };

  const ouvrirGalerie = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Permission refusée", "Autorise l'accès à la galerie.");
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.All,
      quality: 0.8
    });
    garderPreuve(res);
  };

  const ouvrirCamera = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Permission refusée", "Autorise l'accès à la caméra.");
      return;
    }
    const res = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.All,
      quality: 0.8
    });
    garderPreuve(res);
  };

  // ─── ENVOYER ───
  const envoyer = async () => {
    if (!user?.matricule) {
      Alert.alert("Session", "Matricule du mandant introuvable. Reconnecte-toi.");
      return;
    }
    if (!mandat) {
      Alert.alert("Mandat requis", "Choisis le mandat concerné.");
      return;
    }
    if (!titre.trim()) {
      Alert.alert("Titre requis", "Donne un titre à ta réclamation.");
      return;
    }
    if (!objet.trim()) {
      Alert.alert("Description requise", "Décris le problème.");
      return;
    }

    setEnvoi(true);
    try {
      const form = new FormData();
      // colonne mandant    = matricule du mandant
      form.append("mandant", user.matricule);
      // colonne saisir_par = matricule du mandant
      form.append("saisir_par", user.matricule);
      // colonne cilble ("Mandant") : fixée côté serveur, envoyée aussi pour information
      form.append("cible", "Mandant");
      form.append("mandat", mandat); // le NUMÉRO est envoyé, l'intitulé sert seulement à l'affichage
      form.append("titre", titre.trim());
      form.append("objet", objet.trim());

      if (preuve) {
        form.append("preuve_reclamation", {
          uri: preuve.uri,
          type: preuve.type,
          name: preuve.name
        });
      }

      const res = await fetch(API_NOUVELLE, {
        method: "POST",
        body: form
      });
      const data = await res.json().catch(() => null);

      if (data?.success) {
        Alert.alert("Envoyée", `Ta réclamation N° ${data.ordre || ""} a été enregistrée.`, [
          { text: "OK", onPress: () => navigation.goBack() }
        ]);
      } else {
        Alert.alert("Erreur", data?.message || "Envoi impossible.");
      }
    } catch (e) {
      console.log("Erreur envoi :", e);
      Alert.alert("Erreur", "Vérifie ta connexion et réessaie.");
    } finally {
      setEnvoi(false);
    }
  };

  // Texte affiché dans le champ : l'intitulé en priorité
  const texteChamp = mandatIntitule
    ? mandatIntitule
    : chargementMandats
      ? "Chargement..."
      : "Choisir un mandat";

  return (
    <View style={styles.screen}>
      <Header
        variant="back"
        title="Nouvelle réclamation"
        onBackPress={() => navigation.goBack()}
      />

      <KeyboardAvoidingView
        style={styles.flex1}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled
        >
          {/* ── MANDAT ── */}
          <Text style={styles.label}>Mandat *</Text>
          <TouchableOpacity
            style={[styles.select, listeOuverte && styles.selectOuvert]}
            activeOpacity={0.8}
            onPress={() => setListeOuverte((v) => !v)}
          >
            <Text
              style={[styles.selectText, !mandatIntitule && styles.placeholder]}
              numberOfLines={1}
            >
              {texteChamp}
            </Text>
            <Ionicons
              name={listeOuverte ? "chevron-up" : "chevron-down"}
              size={16}
              color={COLORS.grey}
            />
          </TouchableOpacity>

          {/* ── LISTE DES MANDATS DU MANDANT ── */}
          {listeOuverte ? (
            <View style={styles.listeMandats}>
              {chargementMandats ? (
                <ActivityIndicator color={COLORS.navy} style={styles.listeChargement} />
              ) : listeMandats.length === 0 ? (
                <Text style={styles.emptyText}>Aucun mandat pour ce mandant.</Text>
              ) : (
                <ScrollView
                  style={styles.listeScroll}
                  nestedScrollEnabled
                  keyboardShouldPersistTaps="handled"
                >
                  {listeMandats.map((m, i) => {
                    const numero = numeroMandat(m);
                    const intitule = intituleMandat(m);
                    const actif = numero === mandat;
                    return (
                      <TouchableOpacity
                        key={numero || `${intitule}-${i}`}
                        style={[styles.option, actif && styles.optionActif]}
                        activeOpacity={0.8}
                        onPress={() => choisirMandat(m)}
                      >
                        <View style={styles.flex1}>
                          <Text
                            style={[styles.optionText, actif && styles.textBlanc]}
                            numberOfLines={1}
                          >
                            {intitule}
                          </Text>
                          {m.adresse ? (
                            <Text
                              style={[styles.optionSous, actif && styles.textBlancDim]}
                              numberOfLines={1}
                            >
                              {m.adresse}
                            </Text>
                          ) : null}
                        </View>
                        {actif ? (
                          <Ionicons name="checkmark" size={18} color={COLORS.white} />
                        ) : null}
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              )}
            </View>
          ) : null}

          {/* ── TITRE ── */}
          <Text style={styles.label}>Titre *</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex : Fuite d'eau dans la salle de bain"
            placeholderTextColor={COLORS.grey}
            value={titre}
            onChangeText={setTitre}
            maxLength={100}
            returnKeyType="next"
          />

          {/* ── DESCRIPTION ── */}
          <Text style={styles.label}>Description *</Text>
          <TextInput
            style={[styles.input, styles.textarea]}
            placeholder="Décris le problème en détail..."
            placeholderTextColor={COLORS.grey}
            value={objet}
            onChangeText={setObjet}
            multiline
            numberOfLines={5}
            textAlignVertical="top"
            scrollEnabled={false}
          />

          {/* ── PREUVE ── */}
          <Text style={styles.label}>Preuve (photo / vidéo) — optionnel</Text>
          {preuve ? (
            <View style={styles.preuveWrap}>
              {preuve.type.startsWith("video") ? (
                <View style={styles.preuveVideo}>
                  <Ionicons name="videocam" size={28} color={COLORS.white} />
                  <Text style={styles.preuveVideoText}>Vidéo sélectionnée</Text>
                </View>
              ) : (
                <Image source={{ uri: preuve.uri }} style={styles.preuveImage} resizeMode="cover" />
              )}
              <TouchableOpacity
                style={styles.preuveSupprimer}
                onPress={() => setPreuve(null)}
                hitSlop={10}
              >
                <Ionicons name="trash" size={18} color={COLORS.white} />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.btnPreuve}
              activeOpacity={0.8}
              onPress={choisirPreuve}
            >
              <Ionicons name="image" size={20} color={COLORS.navy} />
              <Text style={styles.btnPreuveText}>Ajouter une preuve</Text>
            </TouchableOpacity>
          )}
        </ScrollView>

        {/* ── VALIDER — TOUJOURS VISIBLE ── */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.btnEnvoyer, envoi && styles.btnDisabled]}
            activeOpacity={0.85}
            disabled={envoi}
            onPress={envoyer}
          >
            {envoi ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <Text style={styles.btnEnvoyerText}>Valider</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.light
  },
  container: {
    flex: 1,
    paddingHorizontal: 14,
    paddingTop: 14
  },
  scrollContent: {
    paddingBottom: 16
  },
  flex1: {
    flex: 1
  },
  textBlanc: {
    color: COLORS.white
  },
  textBlancDim: {
    color: "#C9D6F2"
  },
  label: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: "800",
    marginTop: 14,
    marginBottom: 6
  },
  placeholder: {
    color: COLORS.grey
  },
  select: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.white,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "#E6EAF0"
  },
  selectOuvert: {
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    borderColor: COLORS.navy
  },
  selectText: {
    flex: 1,
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: "600"
  },
  input: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "#E6EAF0",
    color: COLORS.navy,
    fontSize: 13
  },
  textarea: {
    height: 110
  },

  /* ── Liste des mandats sous le champ ── */
  listeMandats: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderTopWidth: 0,
    borderColor: COLORS.navy,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    overflow: "hidden"
  },
  listeScroll: {
    maxHeight: 220
  },
  listeChargement: {
    paddingVertical: 14
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderTopWidth: 1,
    borderTopColor: "#EEF1F5"
  },
  optionActif: {
    backgroundColor: COLORS.navy
  },
  optionText: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: "700"
  },
  optionSous: {
    color: COLORS.grey,
    fontSize: 11,
    marginTop: 2
  },
  emptyText: {
    color: COLORS.grey,
    fontSize: 12,
    textAlign: "center",
    paddingVertical: 16
  },

  /* ── Preuve ── */
  btnPreuve: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    paddingVertical: 12,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: COLORS.grey
  },
  btnPreuveText: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: "700"
  },
  preuveWrap: {
    position: "relative",
    borderRadius: 12,
    overflow: "hidden"
  },
  preuveImage: {
    width: "100%",
    height: 160
  },
  preuveVideo: {
    width: "100%",
    height: 120,
    backgroundColor: COLORS.navy,
    alignItems: "center",
    justifyContent: "center",
    gap: 6
  },
  preuveVideoText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: "700"
  },
  preuveSupprimer: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center",
    justifyContent: "center"
  },

  /* ── Footer fixe avec Valider ── */
  footer: {
    backgroundColor: COLORS.white,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 14,
    borderTopWidth: 1,
    borderTopColor: "#E6EAF0"
  },
  btnEnvoyer: {
    backgroundColor: COLORS.navy,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center"
  },
  btnDisabled: {
    opacity: 0.6
  },
  btnEnvoyerText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: "800"
  }
});