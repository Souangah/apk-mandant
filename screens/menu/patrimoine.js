import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Image,
  Modal,
  Linking,
  Alert,
  useWindowDimensions
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";

import Header from "../../config/header";
import { useGlobalUser } from "../../config/global-user";

const COLORS = {
  navy: "#0A2A5E",
  blue: "#0B5ED7",
  gold: "#D9A441",
  goldBg: "#FDF3DD",
  grey: "#8A94A6",
  light: "#F2F4F7",
  white: "#FFFFFF",
  green: "#1E8E3E",
  greenBg: "#E6F4EA",
  orange: "#E8870E",
  orangeBg: "#FFF3E0",
  blueBg: "#EAF2FF",
  black: "#000000",
  border: "#E6EAF0",
  ligne: "#EEF1F5"
};

const API_MANDATS = "https://sidney-espace.sidneyespace.com/api/mandat.php";
const TAILLE_PHOTO = 92;

/* ════════════════════════════════════════════════════════════
   1. FONCTION PRINCIPALE (en première position)
   ════════════════════════════════════════════════════════════ */

export default function Patrimoine() {
  const navigation = useNavigation();
  const { user } = useGlobalUser();

  const [mandats, setMandats] = useState([]);
  const [recherche, setRecherche] = useState("");
  const [chargement, setChargement] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [visionneuse, setVisionneuse] = useState({ visible: false, photos: [], index: 0 });

  const ouvrirVisionneuse = (photos, index = 0) => {
    if (!photos || photos.length === 0) return;
    setVisionneuse({ visible: true, photos, index });
  };

  // ─── Chargement des mandats actifs ───
  const chargerMandats = useCallback(async () => {
    if (!user?.matricule && !user?.nom_prenom) {
      setChargement(false);
      setRefreshing(false);
      return;
    }

    try {
      const base = `matricule=${encodeURIComponent(user.matricule || "")}&nom_prenom=${encodeURIComponent(user.nom_prenom || "")}`;
      const res = await fetch(`${API_MANDATS}?${base}`);
      const data = await res.json();

      if (data.success) {
        setMandats(
          (data.mandats || []).filter((m) => String(m.etat || "").trim().toLowerCase() === "actif")
        );
      } else {
        console.log("Erreur mandats :", data.message, data.error);
      }
    } catch (e) {
      console.log("Erreur mandats :", e);
    } finally {
      setChargement(false);
      setRefreshing(false);
    }
  }, [user?.matricule, user?.nom_prenom]);

  useEffect(() => {
    chargerMandats();
  }, [chargerMandats]);

  // ─── Recherche ───
  const liste = useMemo(() => {
    const texte = recherche.trim().toLowerCase();
    if (texte === "") return mandats;
    return mandats.filter((m) =>
      [m.titre, m.lieu, m.adresse, m.quartier, m.ville]
        .some((v) => String(v || "").toLowerCase().includes(texte))
    );
  }, [mandats, recherche]);

  // ─── Totaux ───
  const totaux = useMemo(() => {
    const locaux = mandats.reduce((a, m) => a + Number(m.nombre_locaux || 0), 0);
    const occupes = mandats.reduce((a, m) => a + Number(m.nombre_loues || 0), 0);
    const vacants = mandats.reduce((a, m) => a + Number(m.nombre_vacants || 0), 0);
    return { mandats: mandats.length, locaux, occupes, vacants, taux: tauxOccupation(occupes, locaux) };
  }, [mandats]);

  const enTete = (
    <View>
      {/* ─── SYNTHÈSE ─── */}
      <Synthese totaux={totaux} />

      {/* ─── ONGLETS (contrôle segmenté) ─── */}
      <View style={styles.segment}>
        <View style={[styles.segmentItem, styles.segmentActif]}>
          <Ionicons name="business" size={13} color={COLORS.white} />
          <Text style={[styles.segmentTexte, { color: COLORS.white }]}>Mes mandats</Text>
        </View>
        <TouchableOpacity
          style={styles.segmentItem}
          activeOpacity={0.8}
          onPress={() => navigation.navigate("LocatairesContentieux")}
        >
          <Ionicons name="warning-outline" size={13} color={COLORS.orange} />
          <Text style={styles.segmentTexte}>Contentieux</Text>
        </TouchableOpacity>
      </View>

      {/* ─── RECHERCHE ─── */}
      <View style={styles.rechercheBox}>
        <Ionicons name="search" size={15} color={COLORS.grey} />
        <TextInput
          style={styles.rechercheInput}
          placeholder="Rechercher un mandat, un quartier..."
          placeholderTextColor={COLORS.grey}
          value={recherche}
          onChangeText={setRecherche}
          returnKeyType="search"
        />
        {!!recherche && (
          <TouchableOpacity onPress={() => setRecherche("")}>
            <Ionicons name="close-circle" size={16} color={COLORS.grey} />
          </TouchableOpacity>
        )}
      </View>

      {/* ─── TITRE DE SECTION ─── */}
      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitre}>Mes mandats actifs</Text>
        <View style={styles.sectionCompteur}>
          <Text style={styles.sectionCompteurTexte}>{liste.length}</Text>
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.screen}>
      <Header title="Mon Patrimoine" showBack={false} rightIcon="filter" />

      <View style={styles.sheet}>
        <FlatList
          data={chargement ? [] : liste}
          keyExtractor={(item, index) => String(item.numero ?? index)}
          renderItem={({ item }) => (
            <CarteMandat
              bien={item}
              onPhoto={(photos) => ouvrirVisionneuse(photos, 0)}
              onDetail={() => navigation.navigate("DetailMandat", { numero: item.numero, titre: item.titre })}
              onLocataires={() =>
                navigation.navigate("ListeLocataire", { mandatNumero: item.numero, mandatTitre: item.titre })
              }
              onContentieux={() =>
                navigation.navigate("LocatairesContentieux", { mandatNumero: item.numero, mandatTitre: item.titre })
              }
            />
          )}
          ListHeaderComponent={enTete}
          ListEmptyComponent={
            chargement ? (
              <ActivityIndicator color={COLORS.navy} style={{ marginTop: 20 }} />
            ) : (
              <View style={styles.emptyCard}>
                <View style={styles.emptyIcone}>
                  <Ionicons name={recherche ? "search-outline" : "business-outline"} size={26} color={COLORS.navy} />
                </View>
                <Text style={styles.emptyTitle}>{recherche ? "Aucun résultat" : "Aucun mandat actif"}</Text>
                <Text style={styles.emptyText}>
                  {recherche ? "Aucun mandat ne correspond à votre recherche." : "Vos mandats actifs apparaîtront ici."}
                </Text>
              </View>
            )
          }
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                chargerMandats();
              }}
            />
          }
        />
      </View>

      <Visionneuse
        visible={visionneuse.visible}
        photos={visionneuse.photos}
        indexInitial={visionneuse.index}
        onFermer={() => setVisionneuse((v) => ({ ...v, visible: false }))}
      />
    </View>
  );
}

/* ════════════════════════════════════════════════════════════
   2. FONCTIONS UTILES
   ════════════════════════════════════════════════════════════ */

const tauxOccupation = (occupes, total) => (total > 0 ? Math.round((occupes / total) * 100) : 0);

const couleurTaux = (taux) => {
  if (taux >= 80) return COLORS.green;
  if (taux >= 50) return COLORS.gold;
  return COLORS.orange;
};

// ─── Ouvrir la localisation du mandat dans Google Maps ───
const localiserMandat = (bien) => {
  const lat = String(bien.latitude || "").trim();
  const lng = String(bien.longitude || "").trim();

  if (lat !== "" && lng !== "" && lat !== "0" && lng !== "0") {
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`);
    return;
  }

  const adresse = [bien.adresse, bien.quartier, bien.ville, bien.lieu]
    .filter((v) => String(v || "").trim() !== "")
    .join(", ");
  if (adresse !== "") {
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(adresse)}`);
    return;
  }

  Alert.alert("Localisation", "Aucune adresse ni coordonnée pour ce mandat.");
};

/* ════════════════════════════════════════════════════════════
   3. SYNTHÈSE : taux à gauche, 4 tuiles à droite
   ════════════════════════════════════════════════════════════ */

function Synthese({ totaux }) {
  const tuiles = [
    { icone: "document-text", valeur: totaux.mandats, label: "Mandats", couleur: COLORS.navy, fond: COLORS.blueBg },
    { icone: "business", valeur: totaux.locaux, label: "Locaux", couleur: COLORS.blue, fond: COLORS.blueBg },
    { icone: "key", valeur: totaux.occupes, label: "Occupés", couleur: COLORS.green, fond: COLORS.greenBg },
    { icone: "home", valeur: totaux.vacants, label: "Vacants", couleur: COLORS.orange, fond: COLORS.orangeBg }
  ];

  return (
    <View style={styles.synthese}>
      {/* Taux d'occupation */}
      <View style={styles.tauxBloc}>
        <View style={styles.tauxCercle}>
          <Text style={styles.tauxValeur}>{totaux.taux}%</Text>
        </View>
        <Text style={styles.tauxLabel}>Occupation</Text>
      </View>

      {/* Grille 2 x 2 */}
      <View style={styles.grille}>
        {tuiles.map((t) => (
          <View key={t.label} style={styles.tuile}>
            <View style={[styles.tuileIcone, { backgroundColor: t.fond }]}>
              <Ionicons name={t.icone} size={13} color={t.couleur} />
            </View>
            <View style={styles.flex1}>
              <Text style={styles.tuileValeur}>{t.valeur}</Text>
              <Text style={styles.tuileLabel} numberOfLines={1}>
                {t.label}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

/* ════════════════════════════════════════════════════════════
   4. CARTE D'UN MANDAT (compacte, photo à gauche)
   ════════════════════════════════════════════════════════════ */

function CarteMandat({ bien, onPhoto, onDetail, onLocataires, onContentieux }) {
  const [photoEnErreur, setPhotoEnErreur] = useState(false);

  const nbLocaux = Number(bien.nombre_locaux || 0);
  const nbOccupes = Number(bien.nombre_loues || 0);
  const nbVacants = Number(bien.nombre_vacants || 0);
  const taux = tauxOccupation(nbOccupes, nbLocaux);
  const couleur = couleurTaux(taux);
  const photos = Array.isArray(bien.photos) && bien.photos.length > 0
    ? bien.photos
    : bien.photo ? [bien.photo] : [];
  const aPhoto = photos.length > 0 && !photoEnErreur;

  return (
    <View style={styles.card}>
      <View style={styles.cardHaut}>
        {/* ─── Photo ─── */}
        <TouchableOpacity activeOpacity={0.85} disabled={!aPhoto} onPress={() => onPhoto(photos)}>
          {aPhoto ? (
            <View>
              <Image
                source={{ uri: photos[0] }}
                style={styles.photo}
                resizeMode="cover"
                onError={() => setPhotoEnErreur(true)}
              />
              {photos.length > 1 && (
                <View style={styles.badgePhotos}>
                  <Ionicons name="images" size={9} color={COLORS.white} />
                  <Text style={styles.badgePhotosText}>{photos.length}</Text>
                </View>
              )}
            </View>
          ) : (
            <View style={[styles.photo, styles.photoVide]}>
              <Ionicons name="business" size={26} color={COLORS.blue} />
            </View>
          )}
        </TouchableOpacity>

        {/* ─── Infos (clic = détail) ─── */}
        <TouchableOpacity style={styles.infos} activeOpacity={0.8} onPress={onDetail}>
          <View style={styles.titreRow}>
            <Text style={styles.titre} numberOfLines={1}>
              {bien.titre}
            </Text>
            <Ionicons name="chevron-forward" size={15} color={COLORS.grey} />
          </View>

          <View style={styles.lieuRow}>
            <Ionicons name="location-sharp" size={11} color={COLORS.gold} />
            <Text style={styles.lieu} numberOfLines={1}>
              {bien.lieu || "Lieu non renseigné"}
            </Text>
          </View>

          <View style={styles.pastillesRow}>
            <Pastille valeur={nbLocaux} label="locaux" couleur={COLORS.navy} fond={COLORS.light} />
            <Pastille valeur={nbOccupes} label="occupés" couleur={COLORS.green} fond={COLORS.greenBg} />
            <Pastille valeur={nbVacants} label="vacants" couleur={COLORS.orange} fond={COLORS.orangeBg} />
          </View>

          <View style={styles.occupationRow}>
            <View style={styles.barreFond}>
              <View style={[styles.barre, { width: `${taux}%`, backgroundColor: couleur }]} />
            </View>
            <Text style={[styles.occupationValeur, { color: couleur }]}>{taux}%</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* ─── Actions ─── */}
      <View style={styles.actionsRow}>
        <BoutonAction icone="navigate-outline" label="Localiser" couleur={COLORS.blue} fond={COLORS.blueBg} onPress={() => localiserMandat(bien)} />
        <BoutonAction icone="people-outline" label="Locataires" couleur={COLORS.navy} fond={COLORS.light} onPress={onLocataires} />
        <BoutonAction icone="warning-outline" label="Contentieux" couleur={COLORS.orange} fond={COLORS.orangeBg} onPress={onContentieux} />
      </View>
    </View>
  );
}

function Pastille({ valeur, label, couleur, fond }) {
  return (
    <View style={[styles.pastille, { backgroundColor: fond }]}>
      <Text style={[styles.pastilleValeur, { color: couleur }]}>{valeur}</Text>
      <Text style={styles.pastilleLabel}>{label}</Text>
    </View>
  );
}

function BoutonAction({ icone, label, couleur, fond, onPress }) {
  return (
    <TouchableOpacity style={[styles.action, { backgroundColor: fond }]} activeOpacity={0.75} onPress={onPress}>
      <Ionicons name={icone} size={13} color={couleur} />
      <Text style={[styles.actionTexte, { color: couleur }]} numberOfLines={1}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

/* ════════════════════════════════════════════════════════════
   5. VISIONNEUSE PLEIN ÉCRAN
   ════════════════════════════════════════════════════════════ */

function Visionneuse({ visible, photos, indexInitial, onFermer }) {
  const { width, height } = useWindowDimensions();
  const [index, setIndex] = useState(indexInitial || 0);
  const refScroll = useRef(null);

  useEffect(() => {
    if (visible) {
      setIndex(indexInitial || 0);
      const timer = setTimeout(() => {
        refScroll.current?.scrollTo({ x: (indexInitial || 0) * width, animated: false });
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [visible, indexInitial, width]);

  if (!visible || !photos || photos.length === 0) return null;

  return (
    <Modal visible={visible} transparent={false} animationType="fade" onRequestClose={onFermer}>
      <View style={styles.visionneuse}>
        <View style={styles.visionneuseHeader}>
          <Text style={styles.visionneuseCompteur}>
            {index + 1} / {photos.length}
          </Text>
          <TouchableOpacity style={styles.visionneuseClose} onPress={onFermer}>
            <Ionicons name="close" size={22} color={COLORS.white} />
          </TouchableOpacity>
        </View>

        <ScrollView
          ref={refScroll}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        >
          {photos.map((uri, i) => (
            <Image
              key={`${uri}-${i}`}
              source={{ uri }}
              style={{ width, height: height - 140 }}
              resizeMode="contain"
            />
          ))}
        </ScrollView>

        <View style={styles.visionneuseDots}>
          {photos.map((_, i) => (
            <View key={i} style={[styles.dot, i === index && styles.dotActif]} />
          ))}
        </View>
      </View>
    </Modal>
  );
}

/* ════════════════════════════════════════════════════════════
   6. STYLES (en dernier)
   ════════════════════════════════════════════════════════════ */

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.navy },
  sheet: {
    flex: 1,
    backgroundColor: COLORS.light,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    marginTop: -12
  },
  content: { padding: 12, paddingBottom: 24 },
  flex1: { flex: 1 },

  // ─── Synthèse ───
  synthese: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border
  },
  tauxBloc: { alignItems: "center" },
  tauxCercle: {
    width: 74,
    height: 74,
    borderRadius: 37,
    borderWidth: 6,
    borderColor: COLORS.gold,
    backgroundColor: COLORS.goldBg,
    alignItems: "center",
    justifyContent: "center"
  },
  tauxValeur: { color: COLORS.navy, fontSize: 17, fontWeight: "900" },
  tauxLabel: { color: COLORS.grey, fontSize: 10, fontWeight: "700", marginTop: 5 },
  grille: { flex: 1, flexDirection: "row", flexWrap: "wrap", rowGap: 8 },
  tuile: { width: "50%", flexDirection: "row", alignItems: "center", gap: 7 },
  tuileIcone: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center"
  },
  tuileValeur: { color: COLORS.navy, fontSize: 14, fontWeight: "900" },
  tuileLabel: { color: COLORS.grey, fontSize: 9.5, fontWeight: "600" },

  // ─── Contrôle segmenté ───
  segment: {
    flexDirection: "row",
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 3,
    marginTop: 12,
    borderWidth: 1,
    borderColor: COLORS.border
  },
  segmentItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: 8,
    borderRadius: 9
  },
  segmentActif: { backgroundColor: COLORS.navy },
  segmentTexte: { color: COLORS.navy, fontSize: 11.5, fontWeight: "800" },

  // ─── Recherche ───
  rechercheBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 10
  },
  rechercheInput: { flex: 1, fontSize: 12, color: COLORS.navy, padding: 0 },

  // ─── Titre de section ───
  sectionRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 14, marginBottom: 8 },
  sectionTitre: { color: COLORS.navy, fontSize: 13, fontWeight: "900" },
  sectionCompteur: {
    backgroundColor: COLORS.navy,
    borderRadius: 9,
    paddingHorizontal: 7,
    paddingVertical: 1
  },
  sectionCompteurTexte: { color: COLORS.white, fontSize: 10, fontWeight: "800" },

  // ─── Carte ───
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: COLORS.navy,
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1
  },
  cardHaut: { flexDirection: "row", gap: 10 },
  photo: { width: TAILLE_PHOTO, height: TAILLE_PHOTO, borderRadius: 12, backgroundColor: COLORS.blueBg },
  photoVide: { alignItems: "center", justifyContent: "center" },
  badgePhotos: {
    position: "absolute",
    bottom: 5,
    right: 5,
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    backgroundColor: "rgba(10,42,94,0.8)",
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 8
  },
  badgePhotosText: { color: COLORS.white, fontSize: 9, fontWeight: "800" },

  infos: { flex: 1, justifyContent: "space-between" },
  titreRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  titre: { flex: 1, fontSize: 13.5, fontWeight: "900", color: COLORS.navy },
  lieuRow: { flexDirection: "row", alignItems: "center", gap: 3, marginTop: 2 },
  lieu: { flex: 1, color: COLORS.grey, fontSize: 10.5 },

  pastillesRow: { flexDirection: "row", gap: 4, marginTop: 6 },
  pastille: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 7
  },
  pastilleValeur: { fontSize: 11, fontWeight: "900" },
  pastilleLabel: { color: COLORS.grey, fontSize: 9, fontWeight: "600" },

  occupationRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 7 },
  barreFond: { flex: 1, height: 5, borderRadius: 3, backgroundColor: COLORS.border, overflow: "hidden" },
  barre: { height: 5, borderRadius: 3 },
  occupationValeur: { fontSize: 10.5, fontWeight: "900", minWidth: 32, textAlign: "right" },

  // ─── Actions ───
  actionsRow: {
    flexDirection: "row",
    gap: 6,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.ligne
  },
  action: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingVertical: 7,
    borderRadius: 9
  },
  actionTexte: { fontSize: 10.5, fontWeight: "800" },

  // ─── Vide ───
  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 24,
    alignItems: "center"
  },
  emptyIcone: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.blueBg,
    alignItems: "center",
    justifyContent: "center"
  },
  emptyTitle: { color: COLORS.navy, fontSize: 13, fontWeight: "800", marginTop: 10 },
  emptyText: { color: COLORS.grey, fontSize: 11, marginTop: 3, textAlign: "center" },

  // ─── Visionneuse ───
  visionneuse: { flex: 1, backgroundColor: COLORS.black },
  visionneuseHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 44,
    paddingHorizontal: 16,
    paddingBottom: 10
  },
  visionneuseClose: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center"
  },
  visionneuseCompteur: { color: COLORS.white, fontSize: 13, fontWeight: "800" },
  visionneuseDots: { flexDirection: "row", justifyContent: "center", gap: 4, paddingVertical: 20 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.5)" },
  dotActif: { width: 14, backgroundColor: COLORS.white }
});