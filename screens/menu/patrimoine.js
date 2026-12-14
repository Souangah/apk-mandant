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
  ActivityIndicator,
  RefreshControl,
  Image,
  Modal,
  Dimensions,
  Linking,
  Alert
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";

import Header from "../../config/header";
import { useGlobalUser } from "../../config/global-user";

// ─────────────────────────────
// CONSTANTES
// ─────────────────────────────
const COLORS = {
  navy: "#0A2A5E",
  blue: "#0B5ED7",
  gold: "#D9A441",
  grey: "#8A94A6",
  light: "#F2F4F7",
  white: "#FFFFFF",
  green: "#1E8E3E",
  greenBg: "#E6F4EA",
  orange: "#E8870E",
  orangeBg: "#FFF3E0",
  blueBg: "#EAF2FF",
  black: "#000000"
};

const API_MANDATS = "https://sidney-espace.sidneyespace.com/api/mandat.php";
const FILTRES = ["Tous", "Actif"];
const LARGEUR_PHOTO = 104;
const LARGEUR_ECRAN = Dimensions.get("window").width;

// ─── Ouvrir la localisation du mandat dans Google Maps ───
const localiserMandat = (bien) => {
  const lat = String(bien.latitude || "").trim();
  const lng = String(bien.longitude || "").trim();

  // 1. Si on a les coordonnées GPS -> position exacte
  if (lat !== "" && lng !== "" && lat !== "0" && lng !== "0") {
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`);
    return;
  }

  // 2. Sinon -> recherche par adresse
  const adresse = [bien.adresse, bien.quartier, bien.ville, bien.lieu].filter((v) => String(v || "").trim() !== "").join(", ");
  if (adresse !== "") {
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(adresse)}`);
    return;
  }

  Alert.alert("Localisation", "Aucune adresse ni coordonnée pour ce mandat.");
};

// ─────────────────────────────
// GALERIE MINIATURE (gauche de la carte)
// ─────────────────────────────
function GalerieMandat({ photos, onOuvrir }) {
  const [index, setIndex] = useState(0);
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    setErreur(false);
    setIndex(0);
  }, [photos?.length]);

  const liste = photos && photos.length > 0 ? photos : [];

  if (liste.length === 0 || erreur) {
    return (
      <TouchableOpacity
        style={styles.photoPlaceholder}
        activeOpacity={0.8}
        onPress={() => onOuvrir(0)}
      >
        <Ionicons
          name="business"
          size={28}
          color={COLORS.blue}
        />
        <Text
          style={styles.photoPlaceholderText}
        >
          Aucune photo
        </Text>
      </TouchableOpacity>
    );
  }

  return (
    <View
      style={styles.galerie}
    >
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={(e) => {
          const x = e.nativeEvent.contentOffset.x;
          setIndex(Math.round(x / LARGEUR_PHOTO));
        }}
        scrollEventThrottle={16}
      >
        {liste.map((uri, i) => (
          <TouchableOpacity
            key={`${uri}-${i}`}
            activeOpacity={0.9}
            onPress={() => onOuvrir(i)}
          >
            <Image
              source={{ uri }}
              style={styles.photo}
              resizeMode="cover"
              onError={() => setErreur(true)}
            />
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Compteur photos */}
      {liste.length > 1 && (
        <View
          style={styles.badgePhotos}
        >
          <Ionicons
            name="images"
            size={10}
            color={COLORS.white}
          />
          <Text
            style={styles.badgePhotosText}
          >
            {index + 1}/{liste.length}
          </Text>
        </View>
      )}

      {/* Petits points */}
      {liste.length > 1 && (
        <View
          style={styles.dots}
        >
          {liste.map((_, i) => (
            <View
              key={i}
              style={[styles.dotPhoto, i === index && styles.dotPhotoActive]}
            />
          ))}
        </View>
      )}
    </View>
  );
}

// ─────────────────────────────
// VISIONNEUSE PLEIN ÉCRAN
// ─────────────────────────────
function Visionneuse({ visible, photos, indexInitial, onFermer }) {
  const [index, setIndex] = useState(indexInitial || 0);

  useEffect(() => {
    if (visible) {
      setIndex(indexInitial || 0);
    }
  }, [visible, indexInitial]);

  if (!photos || photos.length === 0) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="fade"
      onRequestClose={onFermer}
    >
      <View
        style={styles.visionneuse}
      >
        {/* Barre haut */}
        <View
          style={styles.visionneuseHeader}
        >
          <TouchableOpacity
            style={styles.visionneuseClose}
            onPress={onFermer}
          >
            <Ionicons
              name="close"
              size={22}
              color={COLORS.white}
            />
          </TouchableOpacity>
          <Text
            style={styles.visionneuseCompteur}
          >
            {index + 1} / {photos.length}
          </Text>
          <View
            style={styles.visionneuseClose}
          />
        </View>

        {/* Photos en grand */}
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          contentOffset={{ x: (indexInitial || 0) * LARGEUR_ECRAN, y: 0 }}
          onScroll={(e) => {
            const x = e.nativeEvent.contentOffset.x;
            setIndex(Math.round(x / LARGEUR_ECRAN));
          }}
          scrollEventThrottle={16}
        >
          {photos.map((uri, i) => (
            <Image
              key={`${uri}-${i}`}
              source={{ uri }}
              style={styles.photoGrande}
              resizeMode="contain"
            />
          ))}
        </ScrollView>

        {/* Points bas */}
        <View
          style={styles.visionneuseDots}
        >
          {photos.map((_, i) => (
            <View
              key={i}
              style={[styles.dotPhoto, i === index && styles.dotPhotoActive]}
            />
          ))}
        </View>
      </View>
    </Modal>
  );
}

// ─────────────────────────────
// ÉCRAN PATRIMOINE
// ─────────────────────────────
export default function Patrimoine() {
  const navigation = useNavigation();
  const { user } = useGlobalUser();

  const [filtre, setFiltre] = useState("Tous");
  const [mandats, setMandats] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Visionneuse plein écran
  const [visionneuseVisible, setVisionneuseVisible] = useState(false);
  const [visionneusePhotos, setVisionneusePhotos] = useState([]);
  const [visionneuseIndex, setVisionneuseIndex] = useState(0);

  const ouvrirVisionneuse = (photos, index) => {
    if (!photos || photos.length === 0) {
      return;
    }
    setVisionneusePhotos(photos);
    setVisionneuseIndex(index || 0);
    setVisionneuseVisible(true);
  };

  // ─── Chargement des mandats ───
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
        const actifs = (data.mandats || []).filter(
          (m) => String(m.etat || "").trim().toLowerCase() === "actif"
        );
        setMandats(actifs);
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

  // ─── Filtrage ───
  const liste =
    filtre === "Tous"
      ? mandats
      : mandats.filter(
          (b) => String(b.etat || "").trim().toLowerCase() === filtre.toLowerCase()
        );

  // ─── Totaux résumé ───
  const totalLocaux = mandats.reduce((a, m) => a + Number(m.nombre_locaux || 0), 0);
  const totalOccupes = mandats.reduce((a, m) => a + Number(m.nombre_loues || 0), 0);
  const tauxGlobal = totalLocaux > 0 ? Math.round((totalOccupes / totalLocaux) * 100) : 0;

  return (
    <View
      style={styles.screen}
    >
      <Header
        title="Mon Patrimoine"
        showBack={false}
        rightIcon="filter"
      />

      <View
        style={styles.sheet}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                chargerMandats();
              }}
            />
          }
        >
          {/* ─── RÉSUMÉ ─── */}
          <View
            style={styles.summary}
          >
            <View
              style={styles.summaryItem}
            >
              <Text
                style={styles.summaryValue}
              >
                {mandats.length}
              </Text>
              <Text
                style={styles.summaryLabel}
              >
                Mandats actifs
              </Text>
            </View>
            <View
              style={styles.summaryDivider}
            />
            <View
              style={styles.summaryItem}
            >
              <Text
                style={styles.summaryValue}
              >
                {totalLocaux}
              </Text>
              <Text
                style={styles.summaryLabel}
              >
                Locaux
              </Text>
            </View>
            <View
              style={styles.summaryDivider}
            />
            <View
              style={styles.summaryItem}
            >
              <Text
                style={[styles.summaryValue, { color: COLORS.gold }]}
              >
                {tauxGlobal}%
              </Text>
              <Text
                style={styles.summaryLabel}
              >
                Occupation
              </Text>
            </View>
          </View>

          {/* ─── FILTRES ─── */}
          <View
            style={styles.filterRow}
          >
            {FILTRES.map((f) => (
              <TouchableOpacity
                key={f}
                style={[styles.chip, filtre === f && styles.chipActive]}
                onPress={() => setFiltre(f)}
                activeOpacity={0.8}
              >
                <Text
                  style={[styles.chipText, filtre === f && styles.chipTextActive]}
                >
                  {f}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* ─── LISTE ─── */}
          {chargement ? (
            <ActivityIndicator
              color={COLORS.navy}
              style={{ marginTop: 16 }}
            />
          ) : liste.length === 0 ? (
            <View
              style={styles.emptyCard}
            >
              <Ionicons
                name="business-outline"
                size={32}
                color={COLORS.grey}
              />
              <Text
                style={styles.emptyTitle}
              >
                Aucun mandat actif
              </Text>
              <Text
                style={styles.emptyText}
              >
                Vos mandats actifs apparaîtront ici.
              </Text>
            </View>
          ) : (
            liste.map((bien) => {
              const nbLocaux = Number(bien.nombre_locaux || 0);
              const nbOccupes = Number(bien.nombre_loues || 0);
              const nbVacants = Number(bien.nombre_vacants || 0);
              const photos = bien.photos || (bien.photo ? [bien.photo] : []);

              return (
                <View
                  key={bien.numero}
                  style={styles.card}
                >
                  {/* ─── GAUCHE : PHOTOS ─── */}
                  <View
                    style={styles.photoWrap}
                  >
                    <GalerieMandat
                      photos={photos}
                      onOuvrir={(index) => ouvrirVisionneuse(photos, index)}
                    />

                    <View
                      style={styles.badgeActif}
                    >
                      <View
                        style={styles.dot}
                      />
                      <Text
                        style={styles.badgeActifText}
                      >
                        Actif
                      </Text>
                    </View>
                  </View>

                  {/* ─── DROITE : INFOS ─── */}
                  <View
                    style={styles.body}
                  >
                    {/* Zone clic = détail */}
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() =>
                        navigation.navigate("DetailMandat", {
                          numero: bien.numero,
                          titre: bien.titre
                        })
                      }
                    >
                      {/* Ligne 1 : intitulé du mandat */}
                      <View
                        style={styles.titleRow}
                      >
                        <Text
                          style={styles.titre}
                          numberOfLines={1}
                        >
                          {bien.titre}
                        </Text>
                        <Ionicons
                          name="chevron-forward"
                          size={14}
                          color={COLORS.grey}
                        />
                      </View>

                      {/* Ligne 2 : adresse */}
                      <View
                        style={styles.lieuRow}
                      >
                        <Ionicons
                          name="location-sharp"
                          size={11}
                          color={COLORS.blue}
                        />
                        <Text
                          style={styles.lieu}
                          numberOfLines={1}
                        >
                          {bien.lieu || "Lieu non renseigné"}
                        </Text>
                      </View>

                      {/* Ligne 3 : locaux — SANS ICÔNE, libellé + nombre */}
                      <Text
                        style={styles.statsText}
                      >
                        Locaux{" "}
                        <Text
                          style={styles.statsNombre}
                        >
                          {nbLocaux}
                        </Text>
                        {"  •  "}Occupés{" "}
                        <Text
                          style={styles.statsNombre}
                        >
                          {nbOccupes}
                        </Text>
                        {"  •  "}Vacants{" "}
                        <Text
                          style={styles.statsNombre}
                        >
                          {nbVacants}
                        </Text>
                      </Text>
                    </TouchableOpacity>

                    {/* ─── BOUTON LOCALISER LE MANDAT ─── */}
                    <TouchableOpacity
                      style={styles.boutonLocaliser}
                      activeOpacity={0.8}
                      onPress={() => localiserMandat(bien)}
                    >
                      <Ionicons
                        name="navigate"
                        size={11}
                        color={COLORS.white}
                      />
                      <Text
                        style={styles.boutonLocaliserText}
                      >
                        Localiser le mandat
                      </Text>
                    </TouchableOpacity>

                    {/* ─── BOUTON VOIR LOCATAIRES ─── */}
                    <TouchableOpacity
                      style={styles.boutonLocataires}
                      activeOpacity={0.8}
                      onPress={() =>
                        navigation.navigate("ListeLocataire", {
                          mandatNumero: bien.numero,
                          mandatTitre: bien.titre
                        })
                      }
                    >
                      <Ionicons
                        name="people"
                        size={11}
                        color={COLORS.white}
                      />
                      <Text
                        style={styles.boutonLocatairesText}
                      >
                        Voir locataires
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      </View>

      {/* ─── VISIONNEUSE PLEIN ÉCRAN ─── */}
      <Visionneuse
        visible={visionneuseVisible}
        photos={visionneusePhotos}
        indexInitial={visionneuseIndex}
        onFermer={() => setVisionneuseVisible(false)}
      />
    </View>
  );
}

// ─────────────────────────────
// STYLES
// ─────────────────────────────
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.navy },

  sheet: {
    flex: 1,
    backgroundColor: COLORS.light,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    marginTop: -12
  },
  content: { padding: 12, paddingBottom: 20 },

  // ─── Résumé ───
  summary: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.navy,
    borderRadius: 14,
    paddingVertical: 10,
    shadowColor: COLORS.navy,
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4
  },
  summaryItem: { flex: 1, alignItems: "center" },
  summaryValue: { color: COLORS.white, fontSize: 17, fontWeight: "800" },
  summaryLabel: { color: "#B8C4DC", fontSize: 10, marginTop: 1, fontWeight: "600" },
  summaryDivider: { width: 1, height: 24, backgroundColor: "rgba(255,255,255,0.15)" },

  // ─── Filtres ───
  filterRow: { flexDirection: "row", gap: 6, marginTop: 12, marginBottom: 10 },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 18,
    backgroundColor: COLORS.white
  },
  chipActive: { backgroundColor: COLORS.blue },
  chipText: { fontWeight: "700", color: COLORS.grey, fontSize: 12 },
  chipTextActive: { color: COLORS.white },

  // ─── Carte horizontale ───
  card: {
    flexDirection: "row",
    backgroundColor: COLORS.white,
    borderRadius: 14,
    marginBottom: 10,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.07,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2
  },

  // ─── GAUCHE : galerie ───
  photoWrap: { width: LARGEUR_PHOTO, height: LARGEUR_PHOTO, backgroundColor: COLORS.blueBg, position: "relative" },
  galerie: { width: LARGEUR_PHOTO, height: LARGEUR_PHOTO },
  photo: { width: LARGEUR_PHOTO, height: LARGEUR_PHOTO },
  photoPlaceholder: {
    width: LARGEUR_PHOTO,
    height: LARGEUR_PHOTO,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.blueBg
  },
  photoPlaceholderText: { color: COLORS.grey, fontSize: 10, marginTop: 4 },

  badgeActif: {
    position: "absolute",
    top: 6,
    left: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.white,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 11
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.green },
  badgeActifText: { color: COLORS.green, fontSize: 10, fontWeight: "800" },

  badgePhotos: {
    position: "absolute",
    bottom: 18,
    right: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "rgba(10,42,94,0.75)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10
  },
  badgePhotosText: { color: COLORS.white, fontSize: 10, fontWeight: "700" },

  dots: {
    position: "absolute",
    bottom: 6,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    gap: 3
  },
  dotPhoto: { width: 5, height: 5, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.6)" },
  dotPhotoActive: { backgroundColor: COLORS.white, width: 10 },

  // ─── DROITE : infos ───
  body: { flex: 1, padding: 9, justifyContent: "center" },
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 6 },
  titre: { flex: 1, fontSize: 13, fontWeight: "800", color: COLORS.navy },

  lieuRow: { flexDirection: "row", alignItems: "center", gap: 3, marginTop: 3 },
  lieu: { flex: 1, color: COLORS.grey, fontSize: 11 },

  // ─── Ligne locaux : SANS ICÔNE, alignée à gauche comme titre + adresse ───
  statsText: { color: COLORS.grey, fontSize: 11, marginTop: 6, textAlign: "left" },
  statsNombre: { color: COLORS.navy, fontSize: 11, fontWeight: "800" },

  // ─── Bouton Localiser ───
  boutonLocaliser: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: COLORS.blue,
    borderRadius: 9,
    paddingVertical: 6,
    paddingHorizontal: 10,
    marginTop: 7,
    alignSelf: "flex-start"
  },
  boutonLocaliserText: { color: COLORS.white, fontSize: 11, fontWeight: "700" },

  // ─── Bouton Voir locataires ───
  boutonLocataires: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: COLORS.navy,
    borderRadius: 9,
    paddingVertical: 6,
    paddingHorizontal: 10,
    marginTop: 6,
    alignSelf: "flex-start"
  },
  boutonLocatairesText: { color: COLORS.white, fontSize: 11, fontWeight: "700" },

  // ─── Vide ───
  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 20,
    alignItems: "center"
  },
  emptyTitle: { color: COLORS.navy, fontSize: 13, fontWeight: "800", marginTop: 8 },
  emptyText: { color: COLORS.grey, fontSize: 11, marginTop: 3, textAlign: "center" },

  // ─── Visionneuse plein écran ───
  visionneuse: { flex: 1, backgroundColor: COLORS.black },
  visionneuseHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 44,
    paddingHorizontal: 14,
    paddingBottom: 10
  },
  visionneuseClose: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  visionneuseCompteur: { color: COLORS.white, fontSize: 13, fontWeight: "700" },
  photoGrande: { width: LARGEUR_ECRAN, height: LARGEUR_ECRAN },
  visionneuseDots: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 4,
    paddingBottom: 24
  }
});