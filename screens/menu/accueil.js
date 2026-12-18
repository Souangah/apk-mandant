import React, {
  useState,
  useEffect,
  useCallback,
  useRef
} from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Linking,
  Alert,
  Pressable
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  FadeInDown,
  FadeInUp,
  ZoomIn,
  SlideInRight,
  Layout,
  useSharedValue,
  useAnimatedStyle,
  withSpring
} from "react-native-reanimated";

import Header from "../../config/header";
import { useGlobalUser } from "../../config/global-user";
import { enregistrerTokenPush } from "../../service/notification";

const COLORS = {
  navy: "#0A2A5E",
  blue: "#0B5ED7",
  gold: "#D9A441",
  grey: "#8A94A6",
  light: "#F2F4F7",
  white: "#FFFFFF",
  danger: "#E53935",
  orange: "#E67E22",
  green: "#2E7D32",
  purple: "#7C4DFF"
};

const API_PATRIMOINE = "https://sidney-espace.sidneyespace.com/api/patrimoine.php";
const API_REVENUS = "https://sidney-espace.sidneyespace.com/api/revenus.php";
const API_VERSEMENT = "https://sidney-espace.sidneyespace.com/api/versement.php";
const API_GESTIONNAIRE = "https://sidney-espace.sidneyespace.com/api/gestionnaire.php";
const API_FACTURES_ATTENTE = "https://sidney-espace.sidneyespace.com/api/factures-en-attente.php";
const API_FACTURES_VALIDEES = "https://sidney-espace.sidneyespace.com/api/factures-validees.php";
const API_FIN_BAIL = "https://sidney-espace.sidneyespace.com/api/fin-bail-en-attente.php";
const API_BIENS_A_VENDRE = "https://sidney-espace.sidneyespace.com/api/biens-a-vendre.php";
const LIEN_CATALOGUE = "https://s-finances.net/qgs";

// "2026-10" -> "octobre 2026" | "10-2026" -> "octobre 2026"
const libellePeriode = (periode) => {
  if (!periode) {
    return "";
  }
  const parts = String(periode).split("-");
  if (parts.length !== 2) {
    return String(periode);
  }
  const moisNoms = [
    "janvier",
    "février",
    "mars",
    "avril",
    "mai",
    "juin",
    "juillet",
    "août",
    "septembre",
    "octobre",
    "novembre",
    "décembre"
  ];
  let annee = 0;
  let mois = 0;
  if (parts[0].length === 4) {
    annee = Number(parts[0]);
    mois = Number(parts[1]);
  } else {
    mois = Number(parts[0]);
    annee = Number(parts[1]);
  }
  if (!mois || !annee || mois < 1 || mois > 12) {
    return String(periode);
  }
  return `${moisNoms[mois - 1]} ${annee}`;
};

const nettoyerTelephone = (telephone) => {
  const tel = String(telephone || "").replace(/[^0-9]/g, "");
  if (!tel) return "";
  if (tel.startsWith("225")) return tel;
  return "225" + tel;
};

const initiales = (nom) => {
  const mots = String(nom || "").trim().split(/\s+/).filter(Boolean);
  if (mots.length === 0) return "?";
  if (mots.length === 1) return mots[0].slice(0, 2).toUpperCase();
  return (mots[0][0] + mots[1][0]).toUpperCase();
};

// ── Wrapper section : entrée ressort + fondu ──
function SectionAnimee({ delay, children }) {
  return (
    <Animated.View
      entering={FadeInDown
        .springify()
        .damping(18)
        .stiffness(110)
        .mass(0.9)
        .delay(delay)}
      layout={Layout.springify()}
    >
      {children}
    </Animated.View>
  );
}

// ── Carte compteur : zoom + ressort au toucher ──
function CarteCompteur({ icone, couleur, fond, valeur, label, sousLabel, ecran, navigation, index }) {
  const echelle = useSharedValue(1);
  const rotation = useSharedValue(0);

  const styleAnime = useAnimatedStyle(() => ({
    transform: [
      { scale: echelle.value },
      { rotate: `${rotation.value}deg` }
    ]
  }));

  return (
    <Animated.View
      entering={ZoomIn
        .springify()
        .damping(15)
        .stiffness(140)
        .delay(350 + index * 130)}
      layout={Layout.springify()}
      style={styleAnime}
    >
      <Pressable
        style={[styles.compteurCard, { borderTopColor: couleur }]}
        onPress={() => navigation.navigate(ecran)}
        onPressIn={() => {
          echelle.value = withSpring(0.92, { damping: 10, stiffness: 280 });
          rotation.value = withSpring(-1.5, { damping: 10, stiffness: 280 });
        }}
        onPressOut={() => {
          echelle.value = withSpring(1, { damping: 10, stiffness: 280 });
          rotation.value = withSpring(0, { damping: 10, stiffness: 280 });
        }}
      >
        <View
          style={[styles.compteurIcon, { backgroundColor: fond }]}
        >
          <Ionicons
            name={icone}
            size={17}
            color={couleur}
          />
        </View>
        <Text
          style={styles.compteurValeur}
        >
          {valeur}
        </Text>
        <Text
          style={styles.compteurLabel}
          numberOfLines={2}
        >
          {label}
        </Text>
        <Text
          style={styles.compteurSousLabel}
          numberOfLines={1}
        >
          {sousLabel} →
        </Text>
      </Pressable>
    </Animated.View>
  );
}

// ── Carte patrimoine : zoom en cascade + ressort au toucher ──
function CartePatrimoine({ valeur, label, icone, couleur, fond, index, onPress }) {
  const echelle = useSharedValue(1);

  const styleAnime = useAnimatedStyle(() => ({
    transform: [{ scale: echelle.value }]
  }));

  return (
    <Animated.View
      entering={ZoomIn
        .springify()
        .damping(16)
        .stiffness(150)
        .delay(150 + index * 70)}
      layout={Layout.springify()}
      style={styleAnime}
    >
      <Pressable
        style={styles.statItem}
        onPress={onPress}
        onPressIn={() => {
          echelle.value = withSpring(0.92, { damping: 10, stiffness: 300 });
        }}
        onPressOut={() => {
          echelle.value = withSpring(1, { damping: 10, stiffness: 300 });
        }}
      >
        <View
          style={[styles.statIcon, { backgroundColor: fond }]}
        >
          <Ionicons
            name={icone}
            size={15}
            color={couleur}
          />
        </View>
        <Text
          style={styles.statValue}
        >
          {valeur}
        </Text>
        <Text
          style={styles.statLabel}
          numberOfLines={2}
        >
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

// ── Carte Commerciale : largeur fixe réduite pour le scroll horizontal ──
function CarteVenteLocation({ icone, couleur, fond, valeur, label, description, bouton, index, onPress }) {
  const echelle = useSharedValue(1);

  const styleAnime = useAnimatedStyle(() => ({
    transform: [{ scale: echelle.value }]
  }));

  return (
    <Animated.View
      entering={ZoomIn
        .springify()
        .damping(16)
        .stiffness(150)
        .delay(250 + index * 100)}
      layout={Layout.springify()}
      style={[styles.venteLocationWrap, styleAnime]}
    >
      <Pressable
        style={styles.venteLocationCard}
        onPress={onPress}
        onPressIn={() => {
          echelle.value = withSpring(0.96, { damping: 10, stiffness: 300 });
        }}
        onPressOut={() => {
          echelle.value = withSpring(1, { damping: 10, stiffness: 300 });
        }}
      >
        <View
          style={[styles.venteLocationIcon, { backgroundColor: fond }]}
        >
          <Ionicons
            name={icone}
            size={15}
            color={couleur}
          />
        </View>
        <Text
          style={styles.venteLocationValeur}
          numberOfLines={1}
        >
          {valeur}
        </Text>
        <Text
          style={styles.venteLocationLabel}
          numberOfLines={2}
        >
          {label}
        </Text>
        <Text
          style={styles.venteLocationDescription}
          numberOfLines={2}
        >
          {description}
        </Text>
        <View
          style={[styles.venteLocationBouton, { backgroundColor: couleur }]}
        >
          <Text
            style={styles.venteLocationBoutonText}
            numberOfLines={1}
          >
            {bouton}
          </Text>
          <Ionicons
            name="arrow-forward"
            size={10}
            color={COLORS.white}
          />
        </View>
      </Pressable>
    </Animated.View>
  );
}

export default function Accueil({ navigation }) {
  const { user } = useGlobalUser();

  const [periode, setPeriode] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
  const [patrimoine, setPatrimoine] = useState(null);
  const [revenus, setRevenus] = useState(null);
  const [versement, setVersement] = useState(null);
  const [gestionnaire, setGestionnaire] = useState(null);
  const [biensAVendre, setBiensAVendre] = useState(0);
  const [compteurs, setCompteurs] = useState({
    facturesAttente: 0,
    facturesValidees: 0,
    finsBail: 0
  });
  const [chargement, setChargement] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Période en cours : limite max, on ne va jamais au-delà
  const periodeEnCours = (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  })();
  const estPeriodeEnCours = periode >= periodeEnCours;

  const echelleRevenu = useSharedValue(1);
  const styleRevenu = useAnimatedStyle(() => ({
    transform: [{ scale: echelleRevenu.value }]
  }));

  const tokenEnvoye = useRef(false);

  useEffect(() => {
    if (!user?.matricule) {
      return;
    }
    if (tokenEnvoye.current) {
      return;
    }
    tokenEnvoye.current = true;
    enregistrerTokenPush(user.matricule);
  }, [user?.matricule]);

  const chargerAccueil = useCallback(async () => {
    if (!user?.matricule && !user?.nom_prenom) {
      setChargement(false);
      setRefreshing(false);
      return;
    }

    try {
      const base = `matricule=${encodeURIComponent(user.matricule || "")}&nom_prenom=${encodeURIComponent(user.nom_prenom || "")}`;

      const [
        resPatrimoine,
        resRevenus,
        resVersement,
        resGestionnaire,
        resFacturesAttente,
        resFacturesValidees,
        resFinBail,
        resBiensAVendre
      ] = await Promise.all([
        fetch(`${API_PATRIMOINE}?${base}`),
        fetch(`${API_REVENUS}?${base}&periode=${encodeURIComponent(periode)}`),
        fetch(`${API_VERSEMENT}?${base}`),
        fetch(`${API_GESTIONNAIRE}?${base}`),
        fetch(`${API_FACTURES_ATTENTE}?matricule=${encodeURIComponent(user.matricule || "")}`),
        fetch(`${API_FACTURES_VALIDEES}?matricule=${encodeURIComponent(user.matricule || "")}`),
        fetch(`${API_FIN_BAIL}?matricule=${encodeURIComponent(user.matricule || "")}`),
        fetch(`${API_BIENS_A_VENDRE}?matricule=${encodeURIComponent(user.matricule || "")}`)
      ]);

      const dataPatrimoine = await resPatrimoine.json();
      const dataRevenus = await resRevenus.json();
      const dataVersement = await resVersement.json();
      const dataGestionnaire = await resGestionnaire.json();
      const dataFacturesAttente = await resFacturesAttente.json().catch(() => ({}));
      const dataFacturesValidees = await resFacturesValidees.json().catch(() => ({}));
      const dataFinBail = await resFinBail.json().catch(() => ({}));
      const dataBiensAVendre = await resBiensAVendre.json().catch(() => ({}));

      if (dataPatrimoine.success) {
        setPatrimoine(dataPatrimoine.patrimoine);
      }
      if (dataRevenus.success) {
        setRevenus(dataRevenus.revenus);
      } else {
        setRevenus(null);
        console.log("Erreur revenus :", dataRevenus.message, dataRevenus.error);
      }
      if (dataVersement.success) {
        setVersement(dataVersement.versement);
      }
      if (dataGestionnaire.success) {
        setGestionnaire(dataGestionnaire.gestionnaire);
      }

      setCompteurs({
        facturesAttente: Array.isArray(dataFacturesAttente.factures)
          ? dataFacturesAttente.factures.length
          : 0,
        facturesValidees: Array.isArray(dataFacturesValidees.factures)
          ? dataFacturesValidees.factures.length
          : 0,
        finsBail: Array.isArray(dataFinBail.fins_bail)
          ? dataFinBail.fins_bail.length
          : 0
      });

      if (dataBiensAVendre.success) {
        setBiensAVendre(
          typeof dataBiensAVendre.total === "number"
            ? dataBiensAVendre.total
            : Array.isArray(dataBiensAVendre.biens)
              ? dataBiensAVendre.biens.length
              : 0
        );
      }
    } catch (e) {
      console.log("Erreur accueil :", e);
    } finally {
      setChargement(false);
      setRefreshing(false);
    }
  }, [user?.matricule, user?.nom_prenom, periode]);

  useEffect(() => {
    chargerAccueil();
  }, [chargerAccueil]);

  const changerPeriode = (delta) => {
    if (delta > 0 && estPeriodeEnCours) {
      return;
    }
    echelleRevenu.value = withSpring(0.97, { damping: 12, stiffness: 250 }, () => {
      echelleRevenu.value = withSpring(1, { damping: 12, stiffness: 250 });
    });
    const [a, m] = periode.split("-").map(Number);
    const d = new Date(a, m - 1 + delta, 1);
    const nouvellePeriode = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    if (nouvellePeriode > periodeEnCours) {
      return;
    }
    setChargement(true);
    setPeriode(nouvellePeriode);
  };

  // ─── Catalogue quincaillerie ───
  const ouvrirCatalogue = async () => {
    try {
      await Linking.openURL(LIEN_CATALOGUE);
    } catch (e) {
      Alert.alert("Catalogue indisponible", "Impossible d'ouvrir le catalogue quincaillerie.");
    }
  };

  const appelerGestionnaire = async () => {
    const tel = String(gestionnaire?.telephone || "").trim();
    if (!tel) {
      Alert.alert("Téléphone indisponible", "Ce gestionnaire n'a pas de numéro de téléphone.");
      return;
    }
    const url = `tel:${tel.replace(/\s/g, "")}`;
    const ok = await Linking.canOpenURL(url);
    if (ok) {
      Linking.openURL(url);
    } else {
      Alert.alert("Impossible d'appeler", "Votre téléphone ne peut pas passer d'appel.");
    }
  };

  const contacterWhatsApp = async () => {
    const telNettoye = nettoyerTelephone(gestionnaire?.telephone);
    if (!telNettoye) {
      Alert.alert("WhatsApp indisponible", "Ce gestionnaire n'a pas de numéro de téléphone.");
      return;
    }
    const message = encodeURIComponent(`Bonjour ${gestionnaire?.nom_prenom || ""}, je suis mandant, je voudrais des informations sur mes biens.`);
    const urlWa = `https://wa.me/${telNettoye}?text=${message}`;
    try {
      await Linking.openURL(urlWa);
    } catch (e) {
      Linking.openURL(`https://api.whatsapp.com/send?phone=${telNettoye}&text=${message}`);
    }
  };

  return (
    <View
      style={styles.screen}
    >
      <Header
        variant="home"
        role="Mandant"
        onSupportPress={() => navigation.navigate("Support")}
      />

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              chargerAccueil();
            }}
          />
        }
      >
        {/* ───── CARTE REVENU ───── */}
        <Animated.View
          entering={FadeInDown
            .springify()
            .damping(18)
            .stiffness(110)
            .mass(0.9)}
          style={styleRevenu}
        >
          <View
            style={styles.cardNavy}
          >
            <View
              style={styles.cardTop}
            >
              <Animated.View
                entering={ZoomIn
                  .springify()
                  .damping(12)
                  .stiffness(200)
                  .delay(150)}
                style={styles.coin}
              >
                <Ionicons
                  name="cash"
                  size={17}
                  color={COLORS.white}
                />
              </Animated.View>
              <View
                style={styles.flex1}
              >
                <Text
                  style={styles.cardLabel}
                >
                  Revenu des loyers
                </Text>

                <View
                  style={styles.periodRow}
                >
                  <TouchableOpacity
                    onPress={() => changerPeriode(-1)}
                    hitSlop={10}
                  >
                    <Ionicons
                      name="chevron-back"
                      size={13}
                      color={COLORS.white}
                    />
                  </TouchableOpacity>
                  <Text
                    style={styles.periodText}
                  >
                    {libellePeriode(periode)}
                  </Text>
                  <TouchableOpacity
                    onPress={() => changerPeriode(1)}
                    hitSlop={10}
                    disabled={estPeriodeEnCours}
                    style={{ opacity: estPeriodeEnCours ? 0.3 : 1 }}
                  >
                    <Ionicons
                      name="chevron-forward"
                      size={13}
                      color={COLORS.white}
                    />
                  </TouchableOpacity>
                </View>

                {chargement ? (
                  <ActivityIndicator
                    color={COLORS.white}
                    style={{ alignSelf: "flex-start", marginTop: 5 }}
                  />
                ) : (
                  <Animated.Text
                    entering={FadeInUp
                      .springify()
                      .damping(16)
                      .stiffness(150)
                      .delay(200)}
                    style={styles.cardAmount}
                  >
                    {Number(revenus?.total_attendu || 0).toLocaleString("fr-FR")} F CFA
                  </Animated.Text>
                )}

                <Text
                  style={styles.cardSub}
                >
                  {revenus?.nombre_loyers || 0} loyer(s) • Payé : {Number(revenus?.total_paye || 0).toLocaleString("fr-FR")} F • Reste : {Number(revenus?.total_reste || 0).toLocaleString("fr-FR")} F
                </Text>
              </View>
            </View>
          </View>
        </Animated.View>

        {/* ───── MON PATRIMOINE ───── */}
        <SectionAnimee
          delay={120}
        >
          <Text
            style={styles.sectionTitle}
          >
            Mon patrimoine
          </Text>

          {chargement ? (
            <ActivityIndicator
              color={COLORS.navy}
            />
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.statsRow}
            >
              {[
                { value: patrimoine?.total_mandats || 0, label: "Mandats", icon: "document-text", color: COLORS.navy, bg: "#EAF2FF" },
                { value: patrimoine?.total_locaux || 0, label: "Locaux", icon: "business", color: COLORS.blue, bg: "#EAF2FF" },
                { value: patrimoine?.vacant || 0, label: "Vacant", icon: "home", color: COLORS.orange, bg: "#FEF3E2" },
                { value: patrimoine?.occupe || 0, label: "Occupé", icon: "key", color: COLORS.gold, bg: "#FDF3DD" },
                { value: patrimoine?.reserve || 0, label: "Réservé", icon: "bookmark", color: COLORS.purple, bg: "#F0EBFF" },
                { value: patrimoine?.inactif || 0, label: "Inactif", icon: "ban", color: COLORS.grey, bg: "#EEF1F6" }
              ].map((s, index) => (
                <CartePatrimoine
                  key={s.label}
                  index={index}
                  valeur={s.value}
                  label={s.label}
                  icone={s.icon}
                  couleur={s.color}
                  fond={s.bg}
                  onPress={() => navigation.navigate("Patrimoine")}
                />
              ))}
            </ScrollView>
          )}
        </SectionAnimee>

        {/* ───── DERNIER VERSEMENT ───── */}
        <SectionAnimee
          delay={220}
        >
          <Text
            style={styles.sectionTitle}
          >
            Dernier versement
          </Text>

          {chargement ? (
            <ActivityIndicator
              color={COLORS.navy}
            />
          ) : !versement ? (
            <View
              style={styles.emptyCard}
            >
              <Text
                style={styles.emptyText}
              >
                Aucun versement reçu pour le moment.
              </Text>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.versementCard}
              activeOpacity={0.8}
              onPress={() => navigation.navigate("Versement")}
            >
              <View
                style={styles.versementIcon}
              >
                <Ionicons
                  name="wallet"
                  size={15}
                  color={COLORS.white}
                />
              </View>
              <View
                style={styles.flex1}
              >
                <Text
                  style={styles.versementAmount}
                >
                  {Number(versement.montant_total || 0).toLocaleString("fr-FR")} F CFA
                </Text>
                <Text
                  style={styles.versementDate}
                >
                  {versement.date}
                </Text>
                <Text
                  style={styles.versementPeriode}
                >
                  {versement.periode}
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={14}
                color={COLORS.grey}
              />
            </TouchableOpacity>
          )}
        </SectionAnimee>

        {/* ───── COMMERCIALE : ScrollView horizontale ───── */}
        <SectionAnimee
          delay={270}
        >
          <Text
            style={styles.sectionTitle}
          >
            Commerciale
          </Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.venteLocationRow}
          >
            <CarteVenteLocation
              index={0}
              icone="key-outline"
              couleur={COLORS.blue}
              fond="#EAF2FF"
              valeur={patrimoine?.vacant || 0}
              label="Locaux à louer"
              description="Vos locaux vacants disponibles à la location."
              bouton="Voir à louer"
              onPress={() => navigation.navigate("LocauxALouer")}
            />
            <CarteVenteLocation
              index={1}
              icone="pricetag-outline"
              couleur={COLORS.gold}
              fond="#FDF3DD"
              valeur={biensAVendre}
              label="Biens à vendre"
              description="Découvrez les biens mis en vente."
              bouton="Voir à vendre"
              onPress={() => navigation.navigate("BiensAVendre")}
            />
            <CarteVenteLocation
              index={2}
              icone="hammer-outline"
              couleur={COLORS.orange}
              fond="#FEF3E2"
              valeur="QGS"
              label="Catalogue quincaillerie"
              description="Articles de quincaillerie et matériaux."
              bouton="Voir articles"
              onPress={ouvrirCatalogue}
            />
          </ScrollView>
        </SectionAnimee>

        {/* ───── APERÇU ───── */}
        <SectionAnimee
          delay={320}
        >
          <Text
            style={styles.sectionTitle}
          >
            Aperçu
          </Text>

          {chargement ? (
            <ActivityIndicator
              color={COLORS.navy}
            />
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.compteursRow}
            >
              <CarteCompteur
                index={0}
                icone="receipt-outline"
                couleur={COLORS.orange}
                fond="#FEF3E2"
                valeur={compteurs.facturesAttente}
                label="Factures en attente"
                sousLabel="Voir les factures"
                ecran="FacturesEnAttente"
                navigation={navigation}
              />
              <CarteCompteur
                index={1}
                icone="checkmark-circle-outline"
                couleur={COLORS.green}
                fond="#E8F5E9"
                valeur={compteurs.facturesValidees}
                label="Factures validées"
                sousLabel="Voir les factures"
                ecran="FacturesValidees"
                navigation={navigation}
              />
              <CarteCompteur
                index={2}
                icone="log-out-outline"
                couleur={COLORS.purple}
                fond="#F0EBFF"
                valeur={compteurs.finsBail}
                label="Fins de bail en attente"
                sousLabel="Voir les départs"
                ecran="FinBailEnAttente"
                navigation={navigation}
              />
            </ScrollView>
          )}
        </SectionAnimee>

        {/* ───── MON GESTIONNAIRE ───── */}
        <SectionAnimee
          delay={420}
        >
          <Text
            style={styles.sectionTitle}
          >
            Mon gestionnaire
          </Text>

          {chargement ? (
            <ActivityIndicator
              color={COLORS.navy}
            />
          ) : !gestionnaire ? (
            <View
              style={styles.emptyCard}
            >
              <Text
                style={styles.emptyText}
              >
                Aucun gestionnaire affecté pour le moment.
              </Text>
            </View>
          ) : (
            <View
              style={styles.gestionnaireCard}
            >
              <View
                style={styles.gestionnaireTop}
              >
                <Animated.View
                  entering={ZoomIn
                    .springify()
                    .damping(12)
                    .stiffness(200)
                    .delay(500)}
                  style={styles.gestionnaireAvatar}
                >
                  <Text
                    style={styles.gestionnaireInitiales}
                  >
                    {initiales(gestionnaire.nom_prenom)}
                  </Text>
                </Animated.View>
                <View
                  style={styles.flex1}
                >
                  <Text
                    style={styles.gestionnaireNom}
                    numberOfLines={2}
                  >
                    {gestionnaire.nom_prenom}
                  </Text>
                  <Text
                    style={styles.gestionnaireRole}
                  >
                    Gestionnaire Mandant
                  </Text>
                </View>
              </View>

              <View
                style={styles.gestionnaireTelRow}
              >
                <Ionicons
                  name="call"
                  size={12}
                  color={COLORS.grey}
                />
                <Text
                  style={styles.gestionnaireTel}
                >
                  {gestionnaire.telephone}
                </Text>
              </View>

              <View
                style={styles.gestionnaireBtnRow}
              >
                <TouchableOpacity
                  style={styles.btnWhatsApp}
                  activeOpacity={0.8}
                  onPress={contacterWhatsApp}
                >
                  <Ionicons
                    name="logo-whatsapp"
                    size={14}
                    color={COLORS.white}
                  />
                  <Text
                    style={styles.btnWhatsAppText}
                  >
                    WhatsApp
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.btnAppel}
                  activeOpacity={0.8}
                  onPress={appelerGestionnaire}
                >
                  <Ionicons
                    name="call"
                    size={14}
                    color={COLORS.white}
                  />
                  <Text
                    style={styles.btnAppelText}
                  >
                    Appeler
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </SectionAnimee>

        <View
          style={styles.bottomSpace}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.light
  },
  container: {
    flex: 1
  },
  content: {
    paddingHorizontal: 11,
    paddingTop: 0
  },
  flex1: {
    flex: 1
  },
  cardNavy: {
    backgroundColor: COLORS.navy,
    borderRadius: 12,
    padding: 10,
    marginTop: 5,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    elevation: 3,
    shadowColor: "#0A2A5E",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 5
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },
  coin: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.gold,
    alignItems: "center",
    justifyContent: "center"
  },
  cardLabel: {
    color: "#CBD5E1",
    fontSize: 10
  },
  periodRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 1
  },
  periodText: {
    color: COLORS.white,
    fontWeight: "700",
    fontSize: 11
  },
  cardAmount: {
    color: COLORS.white,
    fontSize: 16.5,
    fontWeight: "900",
    marginTop: 1
  },
  cardSub: {
    color: "#CBD5E1",
    fontSize: 10,
    marginTop: 1
  },
  sectionTitle: {
    fontSize: 12.5,
    fontWeight: "800",
    color: COLORS.navy,
    marginTop: 13,
    marginBottom: 6
  },
  statsRow: {
    flexDirection: "row",
    gap: 7,
    paddingRight: 4
  },
  statItem: {
    width: 82,
    backgroundColor: COLORS.white,
    borderRadius: 11,
    paddingVertical: 8,
    paddingHorizontal: 4,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E6EAF0"
  },
  statIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center"
  },
  statValue: {
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.navy,
    marginTop: 3
  },
  statLabel: {
    fontSize: 9,
    color: COLORS.grey,
    textAlign: "center",
    marginTop: 1
  },
  versementCard: {
    backgroundColor: COLORS.white,
    borderRadius: 11,
    padding: 9,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "#E6EAF0"
  },
  versementIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.green,
    alignItems: "center",
    justifyContent: "center"
  },
  versementAmount: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: "900"
  },
  versementDate: {
    color: COLORS.grey,
    fontSize: 10,
    marginTop: 1
  },
  versementPeriode: {
    color: COLORS.navy,
    fontSize: 10,
    fontWeight: "700",
    marginTop: 1
  },

  /* Commerciale : ScrollView horizontale, cartes réduites */
  venteLocationRow: {
    flexDirection: "row",
    gap: 7,
    paddingRight: 4,
    paddingBottom: 2
  },
  venteLocationWrap: {
    width: 128
  },
  venteLocationCard: {
    backgroundColor: COLORS.white,
    borderRadius: 11,
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "#E6EAF0",
    shadowColor: "#0A2A5E",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 5,
    elevation: 2
  },
  venteLocationIcon: {
    width: 27,
    height: 27,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center"
  },
  venteLocationValeur: {
    fontSize: 15,
    fontWeight: "900",
    color: COLORS.navy,
    marginTop: 5
  },
  venteLocationLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.navy,
    marginTop: 1,
    lineHeight: 12,
    minHeight: 24
  },
  venteLocationDescription: {
    fontSize: 8.5,
    color: COLORS.grey,
    marginTop: 1,
    lineHeight: 11,
    minHeight: 22
  },
  venteLocationBouton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    borderRadius: 7,
    paddingVertical: 5,
    paddingHorizontal: 3,
    marginTop: 5
  },
  venteLocationBoutonText: {
    color: COLORS.white,
    fontSize: 9.5,
    fontWeight: "800"
  },

  compteursRow: {
    flexDirection: "row",
    gap: 8,
    paddingRight: 4
  },
  compteurCard: {
    width: 118,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#E6EAF0",
    borderTopWidth: 3,
    shadowColor: "#0A2A5E",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 5,
    elevation: 2
  },
  compteurIcon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center"
  },
  compteurValeur: {
    fontSize: 18,
    fontWeight: "900",
    color: COLORS.navy,
    marginTop: 6
  },
  compteurLabel: {
    fontSize: 10.5,
    fontWeight: "700",
    color: COLORS.navy,
    marginTop: 1,
    lineHeight: 13,
    minHeight: 26
  },
  compteurSousLabel: {
    fontSize: 9.5,
    fontWeight: "700",
    color: COLORS.blue,
    marginTop: 3
  },
  gestionnaireCard: {
    backgroundColor: COLORS.white,
    borderRadius: 11,
    padding: 10,
    borderWidth: 1,
    borderColor: "#E6EAF0"
  },
  gestionnaireTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },
  gestionnaireAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.navy,
    alignItems: "center",
    justifyContent: "center"
  },
  gestionnaireInitiales: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: "900"
  },
  gestionnaireNom: {
    color: COLORS.navy,
    fontSize: 12.5,
    fontWeight: "800"
  },
  gestionnaireRole: {
    color: COLORS.gold,
    fontSize: 10,
    fontWeight: "700",
    marginTop: 1
  },
  gestionnaireFonction: {
    color: COLORS.grey,
    fontSize: 10,
    marginTop: 1
  },
  gestionnaireTelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#EEF1F5"
  },
  gestionnaireTel: {
    color: COLORS.navy,
    fontSize: 11.5,
    fontWeight: "700"
  },
  gestionnaireBtnRow: {
    flexDirection: "row",
    gap: 7,
    marginTop: 8
  },
  btnWhatsApp: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: "#25D366",
    paddingVertical: 8,
    borderRadius: 9
  },
  btnWhatsAppText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: "800"
  },
  btnAppel: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: COLORS.navy,
    paddingVertical: 8,
    borderRadius: 9
  },
  btnAppelText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: "800"
  },
  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 11,
    padding: 11,
    alignItems: "center"
  },
  emptyText: {
    color: COLORS.grey,
    fontSize: 11
  },
  bottomSpace: {
    height: 12
  }
});