import React, { useState, useEffect, useCallback, useMemo, memo } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Image,
  Pressable,
  Modal,
  StatusBar,
  useWindowDimensions
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Header from "../../config/header";
import { useGlobalUser } from "../../config/global-user";

// ═════════════════════════════════════════════
// 1. CONFIGURATION
// ═════════════════════════════════════════════
const API_LOCATAIRES = "https://sidney-espace.sidneyespace.com/api/locataires.php";

const COLORS = {
  navy: "#0A2A5E",
  blue: "#0B5ED7",
  blueSoft: "#EAF2FF",
  gold: "#D9A441",
  goldSoft: "#FBF3E4",
  grey: "#8A94A6",
  greyDark: "#5B6475",
  light: "#F2F4F7",
  border: "#E6EAF0",
  divider: "#EEF1F5",
  white: "#FFFFFF",
  green: "#1E8E3E",
  greenSoft: "#E7F5EC",
  red: "#C62828"
};

// Couleurs d'avatar (choisies selon le nom → stable d'un rendu à l'autre)
const AVATAR_COLORS = ["#0A2A5E", "#0B5ED7", "#1E8E3E", "#B7791F", "#6B46C1", "#C05621"];

// ═════════════════════════════════════════════
// 2. UTILITAIRES
// ═════════════════════════════════════════════
const initiales = (nom) => {
  const mots = String(nom || "").trim().split(/\s+/).filter(Boolean);
  if (mots.length === 0) return "?";
  if (mots.length === 1) return mots[0].slice(0, 2).toUpperCase();
  return (mots[0][0] + mots[1][0]).toUpperCase();
};

const couleurAvatar = (nom) => {
  const s = String(nom || "");
  let hash = 0;
  for (let i = 0; i < s.length; i++) hash = (hash * 31 + s.charCodeAt(i)) | 0;
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

// Minuscules + suppression des accents : "Élodie" est trouvée avec "elodie"
const normaliser = (texte) =>
  String(texte || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();

const pluriel = (n, singulier, plurielForme) => (n > 1 ? plurielForme : singulier);

// ═════════════════════════════════════════════
// 3. HOOK DE DONNÉES
// ═════════════════════════════════════════════
function useLocataires(user, mandatNumero) {
  const [locataires, setLocataires] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [erreur, setErreur] = useState(null);

  const charger = useCallback(async () => {
    if (!user?.matricule && !user?.nom_prenom) {
      setChargement(false);
      setRefreshing(false);
      return;
    }

    setErreur(null);
    try {
      const params = new URLSearchParams({
        matricule: user.matricule || "",
        nom_prenom: user.nom_prenom || ""
      });
      if (mandatNumero) params.append("mandat", mandatNumero);

      const res = await fetch(`${API_LOCATAIRES}?${params.toString()}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const data = await res.json();
      if (data.success) {
        setLocataires(Array.isArray(data.locataires) ? data.locataires : []);
      } else {
        console.log("Erreur locataires :", data.message, data.error);
        setErreur(data.message || "Impossible de charger les locataires.");
      }
    } catch (e) {
      console.log("Erreur locataires :", e);
      setErreur("Vérifiez votre connexion internet puis réessayez.");
    } finally {
      setChargement(false);
      setRefreshing(false);
    }
  }, [user?.matricule, user?.nom_prenom, mandatNumero]);

  useEffect(() => {
    charger();
  }, [charger]);

  const rafraichir = useCallback(() => {
    setRefreshing(true);
    charger();
  }, [charger]);

  const reessayer = useCallback(() => {
    setChargement(true);
    charger();
  }, [charger]);

  return { locataires, chargement, refreshing, erreur, rafraichir, reessayer };
}

// ═════════════════════════════════════════════
// 4. COMPOSANTS D'INTERFACE
// ═════════════════════════════════════════════

// ─── Barre de recherche ───
function BarreRecherche({ valeur, onChange }) {
  return (
    <View style={styles.searchRow}>
      <Ionicons name="search" size={19} color={COLORS.grey} />
      <TextInput
        style={styles.searchInput}
        placeholder="Rechercher un locataire, un local, un mandat..."
        placeholderTextColor={COLORS.grey}
        value={valeur}
        onChangeText={onChange}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
      />
      {valeur.length > 0 && (
        <Pressable onPress={() => onChange("")} hitSlop={10}>
          <Ionicons name="close-circle" size={20} color={COLORS.grey} />
        </Pressable>
      )}
    </View>
  );
}

// ─── Tuile de statistique ───
function TuileStat({ icone, valeur, label, couleur, fond }) {
  return (
    <View style={styles.statTile}>
      <View style={[styles.statIcon, { backgroundColor: fond }]}>
        <Ionicons name={icone} size={16} color={couleur} />
      </View>
      <View>
        <Text style={styles.statValue}>{valeur}</Text>
        <Text style={styles.statLabel}>{label}</Text>
      </View>
    </View>
  );
}

// ─── Avatar (photo cliquable ou initiales) ───
function Avatar({ nom, photoUrl, onPress }) {
  const [erreurPhoto, setErreurPhoto] = useState(false);

  if (photoUrl && !erreurPhoto) {
    return (
      <Pressable
        onPress={() => onPress?.(photoUrl, nom)}
        hitSlop={4}
        style={({ pressed }) => pressed && styles.avatarPressed}
        accessibilityRole="imagebutton"
        accessibilityLabel={`Agrandir la photo de ${nom}`}
      >
        <Image
          source={{ uri: photoUrl }}
          style={styles.avatar}
          resizeMode="cover"
          onError={() => setErreurPhoto(true)}
        />
        <View style={styles.avatarZoom}>
          <Ionicons name="expand" size={11} color={COLORS.white} />
        </View>
      </Pressable>
    );
  }

  return (
    <View style={[styles.avatar, { backgroundColor: couleurAvatar(nom) }]}>
      <Text style={styles.avatarText}>{initiales(nom)}</Text>
    </View>
  );
}

// ─── Ligne d'un local loué ───
function LigneLocal({ local }) {
  return (
    <View style={styles.localRow}>
      <Ionicons name="home" size={12} color={COLORS.blue} />
      <Text style={styles.localTexte} numberOfLines={1}>
        <Text style={styles.localIntitule}>
          {local.local_intitule || "Local sans intitulé"}
        </Text>
        {!!local.mandat_intitule && (
          <Text style={styles.localMandat}>{`  ·  ${local.mandat_intitule}`}</Text>
        )}
      </Text>
    </View>
  );
}

// ─── Carte locataire ───
const CarteLocataire = memo(function CarteLocataire({ locataire, onOuvrirPhoto }) {
  const locaux = locataire.locaux || [];
  const nbLocaux = Number(locataire.nombre_locaux ?? locaux.length) || 0;

  return (
    <View style={styles.card}>
      {/* ─── Colonne gauche : photo ─── */}
      <View style={styles.colPhoto}>
        <Avatar
          nom={locataire.nom_prenom}
          photoUrl={locataire.photo_url}
          onPress={onOuvrirPhoto}
        />
      </View>

      {/* ─── Colonne droite : informations ─── */}
      <View style={styles.colInfos}>
        <View style={styles.identiteRow}>
          <View style={styles.identite}>
            <Text style={styles.nom} numberOfLines={2}>
              {locataire.nom_prenom}
            </Text>
            <Text
              style={[styles.profession, !locataire.profession && styles.professionVide]}
              numberOfLines={1}
            >
              {locataire.profession || "Profession non renseignée"}
            </Text>
          </View>

          <View style={styles.badge}>
            <Text style={styles.badgeValue}>{nbLocaux}</Text>
            <Text style={styles.badgeLabel}>{pluriel(nbLocaux, "local", "locaux")}</Text>
          </View>
        </View>

        {locaux.length > 0 && (
          <View style={styles.cardBody}>
            {locaux.map((local, i) => (
              <LigneLocal key={`${local.contrat_numero ?? "c"}-${i}`} local={local} />
            ))}
          </View>
        )}
      </View>
    </View>
  );
});

// ─── Aperçu photo plein écran ───
function ApercuPhoto({ photo, onFermer }) {
  const { width, height } = useWindowDimensions();
  const [chargementImage, setChargementImage] = useState(true);
  const taille = Math.min(width - 32, height * 0.7);

  useEffect(() => {
    if (photo) setChargementImage(true);
  }, [photo?.url]);

  return (
    <Modal
      visible={!!photo}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onFermer}
    >
      <StatusBar barStyle="light-content" />
      {/* Toucher le fond ferme l'aperçu */}
      <Pressable style={styles.apercuFond} onPress={onFermer}>
        <Pressable style={styles.apercuFermer} onPress={onFermer} hitSlop={12}>
          <Ionicons name="close" size={22} color={COLORS.white} />
        </Pressable>

        {photo && (
          <>
            <View style={{ width: taille, height: taille, justifyContent: "center" }}>
              <Image
                source={{ uri: photo.url }}
                style={[styles.apercuImage, { width: taille, height: taille }]}
                resizeMode="contain"
                onLoadEnd={() => setChargementImage(false)}
              />
              {chargementImage && (
                <ActivityIndicator color={COLORS.white} style={StyleSheet.absoluteFill} />
              )}
            </View>
            <Text style={styles.apercuNom} numberOfLines={2}>
              {photo.nom}
            </Text>
          </>
        )}
      </Pressable>
    </Modal>
  );
}

// ─── États : vide / erreur ───
function EtatVide({ enRecherche }) {
  return (
    <View style={styles.stateCard}>
      <View style={styles.stateIcon}>
        <Ionicons name={enRecherche ? "search-outline" : "people-outline"} size={26} color={COLORS.grey} />
      </View>
      <Text style={styles.stateTitle}>
        {enRecherche ? "Aucun résultat" : "Aucun locataire actif"}
      </Text>
      <Text style={styles.stateText}>
        {enRecherche
          ? "Essayez un autre nom, une profession, un local ou un mandat."
          : "Aucun locataire en contrat actif sur vos mandats pour le moment."}
      </Text>
    </View>
  );
}

function EtatErreur({ message, onRetry }) {
  return (
    <View style={styles.stateCard}>
      <View style={[styles.stateIcon, { backgroundColor: "#FDECEC" }]}>
        <Ionicons name="cloud-offline-outline" size={26} color={COLORS.red} />
      </View>
      <Text style={styles.stateTitle}>Chargement impossible</Text>
      <Text style={styles.stateText}>{message}</Text>
      <Pressable style={styles.retryBtn} onPress={onRetry}>
        <Ionicons name="refresh" size={14} color={COLORS.white} />
        <Text style={styles.retryText}>Réessayer</Text>
      </Pressable>
    </View>
  );
}

// ═════════════════════════════════════════════
// 5. ÉCRAN PRINCIPAL
// ═════════════════════════════════════════════
export default function Locataires({ route, navigation }) {
  const { user } = useGlobalUser();
  const mandatNumero = route?.params?.mandatNumero || "";
  const mandatTitre = route?.params?.mandatTitre || "";

  const { locataires, chargement, refreshing, erreur, rafraichir, reessayer } =
    useLocataires(user, mandatNumero);

  const [recherche, setRecherche] = useState("");
  const enRecherche = recherche.trim().length > 0;

  // ─── Photo affichée en grand ───
  const [photoOuverte, setPhotoOuverte] = useState(null);
  const ouvrirPhoto = useCallback((url, nom) => setPhotoOuverte({ url, nom }), []);
  const fermerPhoto = useCallback(() => setPhotoOuverte(null), []);

  // ─── Filtrage : nom, profession, local, mandat ───
  const locatairesFiltres = useMemo(() => {
    const texte = normaliser(recherche);
    if (!texte) return locataires;
    return locataires.filter((l) => {
      const champs = [
        l.nom_prenom,
        l.profession,
        ...(l.locaux || []).flatMap((x) => [x.local_intitule, x.mandat_intitule])
      ];
      return champs.some((c) => normaliser(c).includes(texte));
    });
  }, [locataires, recherche]);

  // ─── Statistiques ───
  const totalLocaux = useMemo(
    () =>
      locatairesFiltres.reduce(
        (somme, l) => somme + (Number(l.nombre_locaux ?? l.locaux?.length) || 0),
        0
      ),
    [locatairesFiltres]
  );

  const renderItem = useCallback(
    ({ item }) => <CarteLocataire locataire={item} onOuvrirPhoto={ouvrirPhoto} />,
    [ouvrirPhoto]
  );
  const keyExtractor = useCallback((item, i) => String(item.matricule ?? i), []);

  // ─── Contenu selon l'état ───
  const renderListeVide = () => {
    if (chargement) {
      return <ActivityIndicator color={COLORS.navy} style={styles.loader} />;
    }
    if (erreur) return <EtatErreur message={erreur} onRetry={reessayer} />;
    return <EtatVide enRecherche={enRecherche} />;
  };

  return (
    <View style={styles.screen}>
      <Header
        title={mandatTitre ? `Locataires - ${mandatTitre}` : "Mes locataires"}
        showBack
        onBackPress={() => navigation.goBack()}
      />

      <View style={styles.sheet}>
        {/* Zone fixe : recherche + statistiques */}
        <View style={styles.topZone}>
          <BarreRecherche valeur={recherche} onChange={setRecherche} />

          {!chargement && !erreur && (
            <View style={styles.statsRow}>
              <TuileStat
                icone="people"
                valeur={locatairesFiltres.length}
                label={pluriel(locatairesFiltres.length, "Locataire actif", "Locataires actifs")}
                couleur={COLORS.navy}
                fond={COLORS.blueSoft}
              />
              <TuileStat
                icone="business"
                valeur={totalLocaux}
                label={pluriel(totalLocaux, "Local loué", "Locaux loués")}
                couleur={COLORS.gold}
                fond={COLORS.goldSoft}
              />
            </View>
          )}
        </View>

        {/* Liste */}
        <FlatList
          data={chargement || erreur ? [] : locatairesFiltres}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          ListEmptyComponent={renderListeVide}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          initialNumToRender={8}
          windowSize={7}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={rafraichir}
              tintColor={COLORS.navy}
              colors={[COLORS.navy]}
            />
          }
        />
      </View>

      <ApercuPhoto photo={photoOuverte} onFermer={fermerPhoto} />
    </View>
  );
}

// ═════════════════════════════════════════════
// 6. STYLES
// ═════════════════════════════════════════════
const CARD_BASE = {
  backgroundColor: COLORS.white,
  borderRadius: 14,
  borderWidth: 1,
  borderColor: COLORS.border
};

const styles = StyleSheet.create({
  // ─── Structure ───
  screen: { flex: 1, backgroundColor: COLORS.navy },
  sheet: {
    flex: 1,
    backgroundColor: COLORS.light,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    marginTop: -10,
    overflow: "hidden"
  },
  topZone: { paddingHorizontal: 12, paddingTop: 12, paddingBottom: 4 },
  listContent: { paddingHorizontal: 12, paddingTop: 6, paddingBottom: 24, flexGrow: 1 },
  loader: { marginTop: 24 },

  // ─── Recherche ───
  searchRow: {
    ...CARD_BASE,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 14,
    paddingHorizontal: 14,
    minHeight: 48
  },
  searchInput: { flex: 1, fontSize: 14.5, color: COLORS.navy, paddingVertical: 10 },

  // ─── Statistiques ───
  statsRow: { flexDirection: "row", gap: 8, marginTop: 10 },
  statTile: {
    ...CARD_BASE,
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 10
  },
  statIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center"
  },
  statValue: { color: COLORS.navy, fontSize: 17, fontWeight: "900" },
  statLabel: { color: COLORS.grey, fontSize: 10.5, fontWeight: "600", marginTop: 1 },

  // ─── Carte locataire ───
  card: {
    ...CARD_BASE,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    marginBottom: 10,
    shadowColor: COLORS.navy,
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1
  },
  colPhoto: { alignItems: "center" },
  colInfos: { flex: 1, minWidth: 0 },
  identiteRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.navy
  },
  avatarText: { color: COLORS.white, fontSize: 24, fontWeight: "900", letterSpacing: 1 },
  avatarPressed: { opacity: 0.75 },
  avatarZoom: {
    position: "absolute",
    right: -3,
    bottom: -3,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.blue,
    borderWidth: 2,
    borderColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center"
  },

  // ─── Aperçu photo ───
  apercuFond: {
    flex: 1,
    backgroundColor: "rgba(5, 18, 40, 0.92)",
    alignItems: "center",
    justifyContent: "center",
    padding: 16
  },
  apercuFermer: {
    position: "absolute",
    top: 48,
    right: 18,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center"
  },
  apercuImage: { borderRadius: 16 },
  apercuNom: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: "800",
    marginTop: 16,
    textAlign: "center"
  },
  identite: { flex: 1 },
  nom: { color: COLORS.navy, fontSize: 14, fontWeight: "800" },
  profession: { color: COLORS.gold, fontSize: 11.5, fontWeight: "700", marginTop: 2 },
  professionVide: { color: COLORS.grey, fontStyle: "italic", fontWeight: "500" },

  badge: {
    alignItems: "center",
    backgroundColor: COLORS.blueSoft,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    minWidth: 52
  },
  badgeValue: { color: COLORS.blue, fontSize: 15, fontWeight: "900" },
  badgeLabel: { color: COLORS.blue, fontSize: 9.5, fontWeight: "700" },

  // ─── Locaux loués ───
  cardBody: { marginTop: 6, gap: 3 },
  localRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  localTexte: { flex: 1 },
  localIntitule: { color: COLORS.navy, fontSize: 12, fontWeight: "700" },
  localMandat: { color: COLORS.grey, fontSize: 11, fontWeight: "500" },

  // ─── États (vide / erreur) ───
  stateCard: { ...CARD_BASE, padding: 22, alignItems: "center", marginTop: 6 },
  stateIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.light,
    alignItems: "center",
    justifyContent: "center"
  },
  stateTitle: { color: COLORS.navy, fontSize: 14, fontWeight: "800", marginTop: 10 },
  stateText: { color: COLORS.grey, fontSize: 12, marginTop: 4, textAlign: "center", lineHeight: 17 },
  retryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.navy,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 9,
    marginTop: 14
  },
  retryText: { color: COLORS.white, fontSize: 12.5, fontWeight: "800" }
});