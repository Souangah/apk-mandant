import React, {
  useState,
  useEffect,
  useCallback,
  useMemo
} from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Linking,
  Alert,
  Image,
  Modal,
  Dimensions,
  SafeAreaView
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";

import Header from "../../config/header";
import { useGlobalUser } from "../../config/global-user";

const COLORS = {
  navy: "#0A2A5E",
  blue: "#0B5ED7",
  gold: "#D9A441",
  grey: "#8A94A6",
  greyDark: "#5B6678",
  light: "#F2F4F7",
  white: "#FFFFFF",
  border: "#E6EAF0",
  danger: "#E53935",
  orange: "#E67E22",
  green: "#2E7D32",
  whatsapp: "#25D366",
  purple: "#7C4DFF"
};

const API_BIENS_MES = "https://sidney-espace.sidneyespace.com/api/biens-a-vendre.php";
const API_BIENS_AUTRES = "https://sidney-espace.sidneyespace.com/api/biens-a-vendre-autres.php";
const WHATSAPP_SERVICE = "0101513030";
const LARGEUR = Dimensions.get("window").width;

/* ─── 1. FONCTION PRINCIPALE ─── */

export default function BiensAVendre() {
  const navigation = useNavigation();
  const { user } = useGlobalUser();

  const [ongletPrincipal, setOngletPrincipal] = useState("miens"); // "miens" | "autres"
  const [mesBiens, setMesBiens] = useState([]);
  const [autresBiens, setAutresBiens] = useState([]);
  const [recherche, setRecherche] = useState("");
  const [onglet, setOnglet] = useState("Disponible"); // "Disponible" | "Vendu"
  const [chargement, setChargement] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [bienOuvert, setBienOuvert] = useState(null);
  const [photoAgrandie, setPhotoAgrandie] = useState(null);

  const charger = useCallback(async () => {
    if (!user?.matricule) {
      setChargement(false);
      setRefreshing(false);
      return;
    }
    try {
      const matricule = encodeURIComponent(user.matricule);
      const [resMes, resAutres] = await Promise.all([
        fetch(`${API_BIENS_MES}?matricule=${matricule}`),
        fetch(`${API_BIENS_AUTRES}?matricule=${matricule}`)
      ]);
      const [dataMes, dataAutres] = await Promise.all([resMes.json(), resAutres.json()]);
      if (dataMes.success) setMesBiens(dataMes.biens || []);
      if (dataAutres.success) setAutresBiens(dataAutres.biens || []);
    } catch (e) {
      console.log("Erreur biens à vendre :", e);
    } finally {
      setChargement(false);
      setRefreshing(false);
    }
  }, [user?.matricule]);

  useEffect(() => {
    charger();
  }, [charger]);

  const biensOnglet = ongletPrincipal === "miens" ? mesBiens : autresBiens;

  const nbDisponible = useMemo(
    () => mesBiens.filter((b) => String(b.etat || "").toLowerCase().trim() === "disponible").length,
    [mesBiens]
  );
  const nbVendu = useMemo(
    () => mesBiens.filter((b) => String(b.etat || "").toLowerCase().trim() === "vendu").length,
    [mesBiens]
  );

  const liste = useMemo(() => {
    let filtre = biensOnglet;
    // Disponible / Vendu uniquement pour mes biens
    if (ongletPrincipal === "miens") {
      filtre = filtre.filter((b) => String(b.etat || "").toLowerCase().trim() === onglet.toLowerCase());
    }
    const texte = recherche.trim().toLowerCase();
    if (texte === "") return filtre;
    return filtre.filter((b) =>
      String(b.type_bien || "").toLowerCase().includes(texte)
      || String(b.description || "").toLowerCase().includes(texte)
      || String(b.mandat_intitule || "").toLowerCase().includes(texte)
    );
  }, [biensOnglet, ongletPrincipal, onglet, recherche]);

  const changerOngletPrincipal = (nouvel) => {
    setOngletPrincipal(nouvel);
    setBienOuvert(null);
    setRecherche("");
  };

  const changerOnglet = (nouvelOnglet) => {
    setOnglet(nouvelOnglet);
    setBienOuvert(null);
  };

  return (
    <View
      style={styles.screen}
    >
      <Header
        title="Biens à vendre"
        showBack={true}
        onBack={() => navigation.goBack()}
      />

      <View
        style={styles.sheet}
      >
        {/* ─── ONGLETS PRINCIPAUX : Mes biens / Autres biens ─── */}
        <View
          style={styles.ongletsPrincipaux}
        >
          <TouchableOpacity
            style={[
              styles.ongletPrincipal,
              ongletPrincipal === "miens" && styles.ongletPrincipalActif
            ]}
            activeOpacity={0.8}
            onPress={() => changerOngletPrincipal("miens")}
          >
            <Text
              style={[
                styles.ongletPrincipalText,
                ongletPrincipal === "miens" && styles.ongletPrincipalTextActif
              ]}
            >
              Mes biens
            </Text>
            <View
              style={[
                styles.badgeCompteur,
                ongletPrincipal === "miens" && styles.badgeCompteurActif
              ]}
            >
              <Text
                style={[
                  styles.badgeCompteurText,
                  ongletPrincipal === "miens" && styles.badgeCompteurTextActif
                ]}
              >
                {mesBiens.length}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.ongletPrincipal,
              ongletPrincipal === "autres" && styles.ongletPrincipalActif
            ]}
            activeOpacity={0.8}
            onPress={() => changerOngletPrincipal("autres")}
          >
            <Text
              style={[
                styles.ongletPrincipalText,
                ongletPrincipal === "autres" && styles.ongletPrincipalTextActif
              ]}
            >
              Autres biens
            </Text>
            <View
              style={[
                styles.badgeCompteur,
                ongletPrincipal === "autres" && styles.badgeCompteurActif
              ]}
            >
              <Text
                style={[
                  styles.badgeCompteurText,
                  ongletPrincipal === "autres" && styles.badgeCompteurTextActif
                ]}
              >
                {autresBiens.length}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* ─── SOUS-ONGLETS Disponible / Vendu : mes biens uniquement ─── */}
        {ongletPrincipal === "miens" && (
          <View
            style={styles.onglets}
          >
            <TouchableOpacity
              style={[
                styles.onglet,
                onglet === "Disponible" && styles.ongletActif
              ]}
              activeOpacity={0.8}
              onPress={() => changerOnglet("Disponible")}
            >
              <Ionicons
                name="pricetag-outline"
                size={14}
                color={onglet === "Disponible" ? COLORS.white : COLORS.navy}
              />
              <Text
                style={[
                  styles.ongletText,
                  onglet === "Disponible" && styles.ongletTextActif
                ]}
              >
                Disponible ({nbDisponible})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.onglet,
                onglet === "Vendu" && styles.ongletActifVendu
              ]}
              activeOpacity={0.8}
              onPress={() => changerOnglet("Vendu")}
            >
              <Ionicons
                name="checkmark-circle-outline"
                size={14}
                color={onglet === "Vendu" ? COLORS.white : COLORS.navy}
              />
              <Text
                style={[
                  styles.ongletText,
                  onglet === "Vendu" && styles.ongletTextActif
                ]}
              >
                Vendu ({nbVendu})
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <View
          style={styles.rechercheBox}
        >
          <Ionicons
            name="search"
            size={15}
            color={COLORS.grey}
          />
          <TextInput
            style={styles.rechercheInput}
            placeholder="Rechercher un bien, un type, un mandat..."
            placeholderTextColor={COLORS.grey}
            value={recherche}
            onChangeText={setRecherche}
            returnKeyType="search"
          />
          {!!recherche && (
            <TouchableOpacity
              onPress={() => setRecherche("")}
            >
              <Ionicons
                name="close-circle"
                size={16}
                color={COLORS.grey}
              />
            </TouchableOpacity>
          )}
        </View>

        <FlatList
          data={chargement ? [] : liste}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <CarteBien
              item={item}
              user={user}
              autre={ongletPrincipal === "autres"}
              ouvert={bienOuvert === item.id}
              onBasculer={() => setBienOuvert(bienOuvert === item.id ? null : item.id)}
              onPhoto={() => item.photo_url && setPhotoAgrandie(item.photo_url)}
            />
          )}
          ListHeaderComponent={
            chargement ? null : (
              <Text
                style={styles.total}
              >
                {liste.length} bien(s) {ongletPrincipal === "autres" ? "disponible(s)" : onglet === "Disponible" ? "disponible(s)" : "vendu(s)"} {recherche ? "trouvé(s)" : ""}
              </Text>
            )
          }
          ListEmptyComponent={
            chargement ? (
              <ActivityIndicator
                color={COLORS.navy}
                style={{ marginTop: 30 }}
              />
            ) : (
              <View
                style={styles.emptyCard}
              >
                <Ionicons
                  name="pricetag-outline"
                  size={28}
                  color={COLORS.navy}
                />
                <Text
                  style={styles.emptyTitle}
                >
                  {ongletPrincipal === "autres" ? "Aucun autre bien" : onglet === "Disponible" ? "Aucun bien disponible" : "Aucun bien vendu"}
                </Text>
                <Text
                  style={styles.emptyText}
                >
                  {ongletPrincipal === "autres"
                    ? "Aucun autre bien disponible en vente pour le moment."
                    : onglet === "Disponible"
                      ? "Aucun bien disponible en vente sur votre compte."
                      : "Aucun bien vendu pour le moment."}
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
                charger();
              }}
            />
          }
        />
      </View>

      <Modal
        visible={!!photoAgrandie}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setPhotoAgrandie(null)}
      >
        <SafeAreaView
          style={styles.photoModal}
        >
          <TouchableOpacity
            style={styles.photoFermer}
            onPress={() => setPhotoAgrandie(null)}
          >
            <Ionicons
              name="close"
              size={26}
              color={COLORS.white}
            />
          </TouchableOpacity>
          <Image
            source={{ uri: photoAgrandie }}
            style={styles.photoAgrandie}
            resizeMode="contain"
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
}

/* ─── 2. FONCTIONS UTILES ─── */

const formaterMontant = (valeur) => {
  const n = Number(String(valeur || "").replace(/[^0-9.-]/g, ""));
  if (!valeur || isNaN(n)) return "—";
  return `${n.toLocaleString("fr-FR")} F CFA`;
};

const formaterDate = (dateHeure) => {
  const d = String(dateHeure || "").trim();
  if (!d || d.startsWith("0000-00-00")) return "—";
  const dt = new Date(d.replace(" ", "T"));
  if (isNaN(dt.getTime())) return "—";
  return dt.toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" });
};

const dureeMiseEnVente = (dateHeure) => {
  const d = String(dateHeure || "").trim();
  if (!d || d.startsWith("0000-00-00")) return "Durée inconnue";
  const debut = new Date(d.replace(" ", "T"));
  if (isNaN(debut.getTime())) return "Durée inconnue";
  const aujourdhui = new Date();
  debut.setHours(0, 0, 0, 0);
  aujourdhui.setHours(0, 0, 0, 0);
  const diffJours = Math.max(0, Math.floor((aujourdhui - debut) / 86400000));
  if (diffJours === 0) return "Mis en vente aujourd'hui";
  if (diffJours === 1) return "Mis en vente il y a 1 jour";
  if (diffJours < 30) return `En vente depuis ${diffJours} jours`;
  const mois = Math.floor(diffJours / 30);
  const reste = diffJours % 30;
  if (reste === 0) return `En vente depuis ${mois} mois`;
  return `En vente depuis ${mois} mois et ${reste} jour(s)`;
};

const caracteristiques = (description) => {
  const texte = String(description || "").trim();
  if (!texte) return [];
  return texte.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
};

const ouvrirLocalisation = async (item) => {
  const lat = String(item.latitude || "").trim();
  const lng = String(item.longitude || "").trim();
  if (!lat || !lng) {
    Alert.alert("Localisation", "Aucune coordonnée GPS pour ce bien.");
    return;
  }
  const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lng}`)}`;
  const ok = await Linking.canOpenURL(url);
  if (ok) Linking.openURL(url);
  else Alert.alert("Localisation", "Impossible d'ouvrir 【entity-Google Maps¦canonical_name=Google Maps】.");
};

const ouvrirVideo = async (item) => {
  if (!item.video_url) {
    Alert.alert("Vidéo", "Aucune vidéo pour ce bien.");
    return;
  }
  const ok = await Linking.canOpenURL(item.video_url);
  if (ok) Linking.openURL(item.video_url);
  else Alert.alert("Vidéo", "Impossible d'ouvrir cette vidéo.");
};

// WhatsApp service client, message pré-rempli avec le bien
const contacterWhatsApp = async (item, user) => {
  const numero = "225" + WHATSAPP_SERVICE.replace(/[\s+-]/g, "");
  const lignes = [
    `Bonjour, je suis ${user?.nom_prenom || "un mandant"}, je suis intéressé par ce bien à vendre :`,
    `Type : ${item.type_bien || "Bien à vendre"}`,
    item.mandat_intitule ? `Mandat : ${item.mandat_intitule}` : null,
    `Prix : ${formaterMontant(item.prix_1)}`
  ].filter(Boolean);
  const message = encodeURIComponent(lignes.join("\n"));
  try {
    await Linking.openURL(`https://wa.me/${numero}?text=${message}`);
  } catch (e) {
    try {
      await Linking.openURL(`https://api.whatsapp.com/send?phone=${numero}&text=${message}`);
    } catch (e2) {
      Alert.alert("WhatsApp", "Impossible d'ouvrir WhatsApp.");
    }
  }
};

const styleBadgeEtat = (etat) => {
  const e = String(etat || "").toLowerCase().trim();
  if (e === "vendu") return { fond: "#EDE7F6", texte: "#5E35B1" };
  return { fond: "#E8F5E9", texte: COLORS.green };
};

/* ─── 3. CARTE BIEN ─── */

function CarteBien({ item, user, autre, ouvert, onBasculer, onPhoto }) {
  const isYoutube = String(item.video_url || "").includes("youtube") || String(item.video_url || "").includes("youtu.be");
  const isTiktok = String(item.video_url || "").includes("tiktok");
  const badge = styleBadgeEtat(item.etat);
  const estVendu = String(item.etat || "").toLowerCase().trim() === "vendu";

  return (
    <View
      style={styles.card}
    >
      {item.photo_url ? (
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={onPhoto}
        >
          <Image
            source={{ uri: item.photo_url }}
            style={[styles.photo, estVendu && styles.photoVendue]}
            resizeMode="cover"
          />
          <View
            style={styles.badgeDuree}
          >
            <Ionicons
              name="time-outline"
              size={11}
              color={COLORS.white}
            />
            <Text
              style={styles.badgeDureeText}
            >
              {dureeMiseEnVente(item.date_heure)}
            </Text>
          </View>
          <View
            style={styles.badgeVisites}
          >
            <Ionicons
              name="eye-outline"
              size={11}
              color={COLORS.white}
            />
            <Text
              style={styles.badgeVisitesText}
            >
              {item.nombre_visites} visite(s)
            </Text>
          </View>
          {estVendu && (
            <View
              style={styles.bandeauVendu}
            >
              <Text
                style={styles.bandeauVenduText}
              >
                VENDU
              </Text>
            </View>
          )}
        </TouchableOpacity>
      ) : (
        <View
          style={styles.photoVide}
        >
          <Ionicons
            name="image-outline"
            size={28}
            color={COLORS.grey}
          />
          <Text
            style={styles.photoVideText}
          >
            Aucune photo
          </Text>
        </View>
      )}

      <View
        style={styles.cardBody}
      >
        <View
          style={styles.titreRow}
        >
          <Text
            style={styles.typeBien}
            numberOfLines={1}
          >
            {item.type_bien || "Bien à vendre"}
          </Text>
          {!!item.etat && (
            <View
              style={[styles.badgeEtat, { backgroundColor: badge.fond }]}
            >
              <Text
                style={[styles.badgeEtatText, { color: badge.texte }]}
              >
                {item.etat}
              </Text>
            </View>
          )}
        </View>

        {!!item.mandat_intitule && (
          <Text
            style={styles.mandat}
            numberOfLines={1}
          >
            Mandat : {item.mandat_intitule}
          </Text>
        )}

        {/* Prix : prix 1 seul pour les autres, prix 1 et 2 pour mes biens */}
        {autre ? (
          <View
            style={styles.prixRow}
          >
            <View
              style={styles.prixBox}
            >
              <Text
                style={styles.prixLabel}
              >
                Prix
              </Text>
              <Text
                style={styles.prixValeur}
              >
                {formaterMontant(item.prix_1)}
              </Text>
            </View>
          </View>
        ) : (
          <View
            style={styles.prixRow}
          >
            <View
              style={styles.prixBox}
            >
              <Text
                style={styles.prixLabel}
              >
                Prix 1
              </Text>
              <Text
                style={styles.prixValeur}
              >
                {formaterMontant(item.prix_1)}
              </Text>
            </View>
            <View
              style={styles.prixBox}
            >
              <Text
                style={styles.prixLabel}
              >
                Prix 2
              </Text>
              <Text
                style={styles.prixValeur}
              >
                {formaterMontant(item.prix_2)}
              </Text>
            </View>
          </View>
        )}

        <Text
          style={styles.dateMiseEnVente}
        >
          Mis en vente le {formaterDate(item.date_heure)} • {dureeMiseEnVente(item.date_heure)}
        </Text>

        <View
          style={styles.actionsRow}
        >
          {!!item.video_url && (
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: isTiktok ? "#000000" : "#FF0000" }]}
              activeOpacity={0.8}
              onPress={() => ouvrirVideo(item)}
            >
              <Ionicons
                name="play"
                size={12}
                color={COLORS.white}
              />
              <Text
                style={styles.actionBtnText}
              >
                {isYoutube ? "YouTube" : isTiktok ? "TikTok" : "Vidéo"}
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: COLORS.green }]}
            activeOpacity={0.8}
            onPress={() => ouvrirLocalisation(item)}
          >
            <Ionicons
              name="location-outline"
              size={12}
              color={COLORS.white}
            />
            <Text
              style={styles.actionBtnText}
            >
              Localisation
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: COLORS.navy }]}
            activeOpacity={0.8}
            onPress={onBasculer}
          >
            <Text
              style={styles.actionBtnText}
            >
              {ouvert ? "Masquer" : "Détails"}
            </Text>
            <Ionicons
              name={ouvert ? "chevron-up" : "chevron-down"}
              size={12}
              color={COLORS.white}
            />
          </TouchableOpacity>
        </View>

        {/* ─── WHATSAPP : autres biens uniquement ─── */}
        {autre && (
          <TouchableOpacity
            style={styles.boutonWhatsApp}
            activeOpacity={0.85}
            onPress={() => contacterWhatsApp(item, user)}
          >
            <Ionicons
              name="logo-whatsapp"
              size={16}
              color={COLORS.white}
            />
            <Text
              style={styles.boutonWhatsAppText}
            >
              Contacter sur WhatsApp
            </Text>
          </TouchableOpacity>
        )}

        {ouvert && (
          <View
            style={styles.details}
          >
            <Text
              style={styles.detailsTitre}
            >
              Caractéristiques
            </Text>
            {caracteristiques(item.description).length > 0 ? (
              caracteristiques(item.description).map((ligne, i) => (
                <View
                  key={i}
                  style={styles.caracRow}
                >
                  <Ionicons
                    name="checkmark-circle"
                    size={13}
                    color={COLORS.green}
                  />
                  <Text
                    style={styles.caracText}
                  >
                    {ligne}
                  </Text>
                </View>
              ))
            ) : (
              <Text
                style={styles.aucunText}
              >
                Aucune caractéristique renseignée.
              </Text>
            )}

            <Text
              style={[styles.detailsTitre, { marginTop: 12 }]}
            >
              Localisation
            </Text>
            <Text
              style={styles.localisationText}
            >
              {item.latitude && item.longitude
                ? `Latitude : ${item.latitude} — Longitude : ${item.longitude}`
                : "Coordonnées GPS non renseignées."}
            </Text>
            <TouchableOpacity
              style={styles.boutonCarte}
              activeOpacity={0.8}
              onPress={() => ouvrirLocalisation(item)}
            >
              <Ionicons
                name="map-outline"
                size={14}
                color={COLORS.blue}
              />
              <Text
                style={styles.boutonCarteText}
              >
                Voir sur Google Maps
              </Text>
            </TouchableOpacity>

            <Text
              style={[styles.detailsTitre, { marginTop: 12 }]}
            >
              Visites — {item.nombre_visites} visite(s)
            </Text>
            {item.nombre_visites === 0 ? (
              <Text
                style={styles.aucunText}
              >
                Aucune visite enregistrée pour ce bien.
              </Text>
            ) : (
              item.visites.map((visite) => (
                <View
                  key={String(visite.id)}
                  style={styles.visiteCard}
                >
                  <View
                    style={styles.visiteTop}
                  >
                    <View
                      style={styles.visiteAvatar}
                    >
                      <Ionicons
                        name="person"
                        size={14}
                        color={COLORS.white}
                      />
                    </View>
                    <View
                      style={styles.flex1}
                    >
                      <Text
                        style={styles.visiteProspect}
                        numberOfLines={1}
                      >
                        {visite.visiteur_nom || visite.visiter_par || "Prospect"}
                      </Text>
                      <Text
                        style={styles.visiteDate}
                      >
                        {formaterDate(visite.date_heure)}
                        {visite.etat ? ` • ${visite.etat}` : ""}
                      </Text>
                    </View>
                  </View>
                  {!!visite.rapport && (
                    <View
                      style={styles.avisBox}
                    >
                      <Text
                        style={styles.avisLabel}
                      >
                        Avis du prospect :
                      </Text>
                      <Text
                        style={styles.avisText}
                      >
                        {visite.rapport}
                      </Text>
                    </View>
                  )}
                </View>
              ))
            )}
          </View>
        )}
      </View>
    </View>
  );
}

/* ─── 4. STYLES ─── */

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.navy },
  sheet: {
    flex: 1,
    backgroundColor: COLORS.light,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    marginTop: -12,
    paddingHorizontal: 12,
    paddingTop: 12
  },
  content: { paddingBottom: 24 },
  flex1: { flex: 1 },

  ongletsPrincipaux: {
    flexDirection: "row",
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10
  },
  ongletPrincipal: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 9,
    borderRadius: 9
  },
  ongletPrincipalActif: { backgroundColor: COLORS.navy },
  ongletPrincipalText: { fontSize: 12, fontWeight: "800", color: COLORS.grey },
  ongletPrincipalTextActif: { color: COLORS.white },
  badgeCompteur: {
    minWidth: 20,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
    backgroundColor: COLORS.light,
    alignItems: "center"
  },
  badgeCompteurActif: { backgroundColor: "rgba(255,255,255,0.25)" },
  badgeCompteurText: { fontSize: 10, fontWeight: "800", color: COLORS.grey },
  badgeCompteurTextActif: { color: COLORS.white },

  onglets: { flexDirection: "row", gap: 8, marginBottom: 10 },
  onglet: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: COLORS.border
  },
  ongletActif: { backgroundColor: COLORS.green, borderColor: COLORS.green },
  ongletActifVendu: { backgroundColor: COLORS.purple, borderColor: COLORS.purple },
  ongletText: { color: COLORS.navy, fontSize: 12, fontWeight: "800" },
  ongletTextActif: { color: COLORS.white },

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
    marginBottom: 8
  },
  rechercheInput: { flex: 1, fontSize: 12, color: COLORS.navy, padding: 0 },
  total: { color: COLORS.grey, fontSize: 11, fontWeight: "700", marginBottom: 8 },

  card: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden"
  },
  photo: { width: "100%", height: 190, backgroundColor: "#EEF1F6" },
  photoVendue: { opacity: 0.75 },
  photoVide: {
    width: "100%",
    height: 120,
    backgroundColor: "#EEF1F6",
    alignItems: "center",
    justifyContent: "center",
    gap: 4
  },
  photoVideText: { color: COLORS.grey, fontSize: 11 },
  badgeDuree: {
    position: "absolute",
    top: 10,
    left: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(10,42,94,0.85)",
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 4
  },
  badgeDureeText: { color: COLORS.white, fontSize: 10, fontWeight: "700" },
  badgeVisites: {
    position: "absolute",
    bottom: 10,
    right: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(0,0,0,0.65)",
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 4
  },
  badgeVisitesText: { color: COLORS.white, fontSize: 10, fontWeight: "700" },
  bandeauVendu: {
    position: "absolute",
    top: 12,
    right: -32,
    width: 130,
    backgroundColor: COLORS.purple,
    paddingVertical: 5,
    alignItems: "center",
    transform: [{ rotate: "45deg" }]
  },
  bandeauVenduText: { color: COLORS.white, fontSize: 11, fontWeight: "900", letterSpacing: 1 },

  cardBody: { padding: 12 },
  titreRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  typeBien: { fontSize: 14, fontWeight: "900", color: COLORS.navy, flex: 1 },
  badgeEtat: { backgroundColor: "#E8F5E9", borderRadius: 20, paddingHorizontal: 8, paddingVertical: 3 },
  badgeEtatText: { color: COLORS.green, fontSize: 10, fontWeight: "800" },
  mandat: { color: COLORS.blue, fontSize: 11, fontWeight: "700", marginTop: 2 },

  prixRow: { flexDirection: "row", gap: 8, marginTop: 10 },
  prixBox: {
    flex: 1,
    backgroundColor: COLORS.light,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: COLORS.border
  },
  prixLabel: { color: COLORS.grey, fontSize: 10, fontWeight: "700" },
  prixValeur: { color: COLORS.navy, fontSize: 13, fontWeight: "900", marginTop: 1 },
  dateMiseEnVente: { color: COLORS.grey, fontSize: 10, marginTop: 8 },

  actionsRow: { flexDirection: "row", gap: 6, marginTop: 10, flexWrap: "wrap" },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7
  },
  actionBtnText: { color: COLORS.white, fontSize: 11, fontWeight: "800" },

  boutonWhatsApp: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    backgroundColor: COLORS.whatsapp,
    borderRadius: 10,
    paddingVertical: 10,
    marginTop: 10
  },
  boutonWhatsAppText: { color: COLORS.white, fontSize: 12, fontWeight: "900" },

  details: { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: COLORS.border },
  detailsTitre: { color: COLORS.navy, fontSize: 12, fontWeight: "900", marginBottom: 6 },
  caracRow: { flexDirection: "row", gap: 6, marginTop: 4, alignItems: "flex-start" },
  caracText: { color: COLORS.greyDark, fontSize: 11.5, flex: 1, lineHeight: 16 },
  aucunText: { color: COLORS.grey, fontSize: 11, marginTop: 2 },
  localisationText: { color: COLORS.greyDark, fontSize: 11.5 },
  boutonCarte: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#EAF2FF",
    borderRadius: 9,
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginTop: 8,
    alignSelf: "flex-start"
  },
  boutonCarteText: { color: COLORS.blue, fontSize: 11, fontWeight: "800" },

  visiteCard: {
    backgroundColor: COLORS.light,
    borderRadius: 12,
    padding: 10,
    marginTop: 8,
    borderWidth: 1,
    borderColor: COLORS.border
  },
  visiteTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  visiteAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.purple,
    alignItems: "center",
    justifyContent: "center"
  },
  visiteProspect: { color: COLORS.navy, fontSize: 12, fontWeight: "800" },
  visiteDate: { color: COLORS.grey, fontSize: 10, marginTop: 1 },
  avisBox: {
    backgroundColor: COLORS.white,
    borderRadius: 9,
    padding: 9,
    marginTop: 8,
    borderWidth: 1,
    borderColor: COLORS.border
  },
  avisLabel: { color: COLORS.navy, fontSize: 10.5, fontWeight: "800" },
  avisText: { color: COLORS.greyDark, fontSize: 11.5, lineHeight: 16, marginTop: 2 },

  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    marginTop: 8
  },
  emptyTitle: { color: COLORS.navy, fontSize: 13, fontWeight: "800", marginTop: 10 },
  emptyText: { color: COLORS.grey, fontSize: 11, marginTop: 3, textAlign: "center" },

  photoModal: { flex: 1, backgroundColor: "rgba(0,0,0,0.95)", justifyContent: "center" },
  photoFermer: { position: "absolute", top: 12, right: 12, zIndex: 2, padding: 6 },
  photoAgrandie: { width: LARGEUR, height: "80%" }
});