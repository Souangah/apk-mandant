import React, {
  useState,
  useEffect,
  useCallback
} from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { useGlobalUser } from "./global-user";

/* ═══════════════ PALETTE ═══════════════ */
const COLORS = {
  navyDeep: "#071D45",
  navy: "#0A2A5E",
  navyLight: "#0B3A82",
  gold: "#D9A441",
  goldBright: "#F2B632",
  white: "#FFFFFF",
  muted: "#9AA8C7",
  red: "#E53935",
  softBlue: "#E6EEFB",
  glass: "rgba(255,255,255,0.08)",
  glassBorder: "rgba(255,255,255,0.18)",
};

// Image du bâtiment (fond du header d'accueil)
const IMAGE_MAISON = require("../assets/images/maison2.jpg");

const API_NOTIFICATIONS = "https://sidney-espace.sidneyespace.com/api/liste-notification.php";
const API_CATEGORIE = "https://sidney-espace.sidneyespace.com/api/categorie-mandant.php";

/* ═══════════════ HELPERS ═══════════════ */

function formaterNom(nom = "") {
  const premier = String(nom).trim().split(" ")[0] || "";
  return premier.charAt(0).toUpperCase() + premier.slice(1).toLowerCase();
}

// Sexe du mandant (dans sessions) -> Monsieur / Madame
// Accepte : "Masculin", "M", "Homme" / "Feminin", "F", "Femme"
function civiliteDepuisSexe(sexe = "") {
  const s = String(sexe).trim().toLowerCase();
  if (s.startsWith("f")) return "Madame";
  return "Monsieur";
}

// Heure actuelle -> Bonjour (00h00 - 12h59) / Bonsoir (13h00 - 23h59)
function salutationSelonHeure() {
  const heure = new Date().getHours();
  if (heure >= 13) return "Bonsoir";
  return "Bonjour";
}

// Première valeur non vide parmi les sources possibles de la catégorie
function categorieDepuisSources(...sources) {
  for (const valeur of sources) {
    const texte = String(valeur || "").trim();
    if (texte !== "" && texte.toLowerCase() !== "client vip") return texte;
  }
  return "";
}

/* ═══════════════ SOUS-COMPOSANTS ═══════════════ */

function GlassButton({ icon, onPress, size = 32 }) {
  return (
    <TouchableOpacity
      style={[
        styles.glassBtn,
        { width: size, height: size, borderRadius: size / 2 },
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Ionicons
        name={icon}
        size={size * 0.52}
        color={COLORS.white}
      />
    </TouchableOpacity>
  );
}

// Logo : maison + 4 petites fenêtres
function LogoMaison({ color = COLORS.gold, size = 34, fenetres = COLORS.gold }) {
  const f = size * 0.13;
  return (
    <View
      style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}
    >
      <Ionicons
        name="home-outline"
        size={size}
        color={color}
      />
      <View
        style={[
          styles.fenetres,
          { top: size * 0.46, width: f * 2 + 2 }
        ]}
      >
        <View
          style={[
            styles.fenetre,
            { width: f, height: f, backgroundColor: fenetres }
          ]}
        />
        <View
          style={[
            styles.fenetre,
            { width: f, height: f, backgroundColor: fenetres }
          ]}
        />
        <View
          style={[
            styles.fenetre,
            { width: f, height: f, backgroundColor: fenetres }
          ]}
        />
        <View
          style={[
            styles.fenetre,
            { width: f, height: f, backgroundColor: fenetres }
          ]}
        />
      </View>
    </View>
  );
}

// Bloc marque : logo + "Sidney espace immobilier" + slogan souligné d'or
function BlocMarque() {
  return (
    <View
      style={styles.marque}
    >
      <View
        style={styles.marqueLigne}
      >
        <LogoMaison />
        <View>
          <Text
            style={styles.marqueTitre}
          >
            Sidney espace
          </Text>
          <Text
            style={styles.marqueTitre}
          >
            <Text
              style={styles.marquePay}
            >
              immobilier
            </Text>
          </Text>
        </View>
      </View>
      <Text
        style={styles.slogan}
        numberOfLines={1}
      >
        Gérez votre patrimoine en toute confiance
      </Text>
      <LinearGradient
        colors={[COLORS.gold, "rgba(217,164,65,0)"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.sloganTrait}
      />
    </View>
  );
}

// Cloche + pastille rouge
function Cloche({ count, onPress }) {
  return (
    <TouchableOpacity
      style={styles.cloche}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Ionicons
        name="notifications-outline"
        size={26}
        color={COLORS.white}
      />
      {!!count && (
        <View
          style={styles.clocheBadge}
        >
          <Text
            style={styles.clocheBadgeText}
          >
            {count > 9 ? "9+" : count}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

/* ═══════════════ COMPOSANT PRINCIPAL ═══════════════ */

export default function Header({
  variant = "page", // "home" | "page" | "back"

  // page / back
  title,
  subtitle,
  showBack = false,
  onBackPress,
  onBack,
  rightIcon,
  onRightPress,

  // home
  name,
  civilite,
  sexe,
  role,
  categorie,
  badgeLabel,
  notifCount = null, // null = le Header récupère lui-même le nombre de non lues
  onNotifPress,
  onSupportPress,
}) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { user, sessions } = useGlobalUser();

  // "back" = variante page AVEC bouton retour
  const isHome = variant === "home";
  const isBack = variant === "back";
  const afficherRetour = isBack || showBack;

  const handleBack = () => {
    if (onBackPress) return onBackPress();
    if (onBack) return onBack();
    if (navigation.canGoBack()) navigation.goBack();
  };

  // ─── Compteur de notifications non lues ───
  // Si l'écran ne passe pas notifCount, le Header le charge lui-même.
  const [nonLuesInterne, setNonLuesInterne] = useState(0);

  const chargerNonLues = useCallback(async () => {
    if (!user?.matricule) return;
    try {
      const res = await fetch(`${API_NOTIFICATIONS}?mandant=${encodeURIComponent(user.matricule)}`);
      const data = await res.json().catch(() => null);
      if (data?.success) setNonLuesInterne(data.non_lues || 0);
    } catch (e) {
      console.log("Erreur compteur notifications :", e);
    }
  }, [user?.matricule]);

  useEffect(() => {
    if (notifCount !== null) return;
    chargerNonLues();
  }, [notifCount, chargerNonLues]);

  // Recharger le compteur à chaque fois qu'on revient sur l'écran
  useEffect(() => {
    if (notifCount !== null) return;
    const unsubscribe = navigation.addListener("focus", () => {
      chargerNonLues();
    });
    return unsubscribe;
  }, [navigation, notifCount, chargerNonLues]);

  const compteurAffiche = notifCount !== null ? notifCount : nonLuesInterne;

  const handleNotif = () => {
    if (onNotifPress) return onNotifPress();
    navigation.navigate("ListeNotification");
  };

  // ─── Catégorie du mandant ───
  // Ordre : prop categorie -> user / sessions -> API categorie-mandant.php
  // L'ancien badgeLabel "Client VIP" est ignoré.
  const categorieLocale = categorieDepuisSources(
    categorie,
    user?.categorie,
    user?.categorie_mandant,
    sessions?.categorie,
    sessions?.categorie_mandant,
    sessions?.user?.categorie
  );

  const [categorieInterne, setCategorieInterne] = useState("");

  const chargerCategorie = useCallback(async () => {
    if (!user?.matricule) return;
    try {
      const res = await fetch(`${API_CATEGORIE}?matricule=${encodeURIComponent(user.matricule)}`);
      const data = await res.json().catch(() => null);
      if (data?.success) setCategorieInterne(String(data.categorie || "").trim());
    } catch (e) {
      console.log("Erreur catégorie mandant :", e);
    }
  }, [user?.matricule]);

  useEffect(() => {
    if (categorieLocale !== "") return;
    chargerCategorie();
  }, [categorieLocale, chargerCategorie]);

  useEffect(() => {
    if (categorieLocale !== "") return;
    const unsubscribe = navigation.addListener("focus", () => {
      chargerCategorie();
    });
    return unsubscribe;
  }, [navigation, categorieLocale, chargerCategorie]);

  const categorieAffichee = categorieLocale !== "" ? categorieLocale : categorieInterne;

  // ─── Politesse : sexe dans sessions (priorité) → sinon prop sexe → sinon user.sexe ───
  const sexeMandant =
    sexe ||
    sessions?.sexe ||
    user?.sexe ||
    sessions?.user?.sexe ||
    user?.sessions?.sexe ||
    "";

  const titreCivilite = civilite || civiliteDepuisSexe(sexeMandant);

  // ─── Salutation : Bonjour 00h00-12h59 / Bonsoir 13h00-23h59 ───
  const salutation = salutationSelonHeure();

  // Nom : prop name → sinon sessions.nom_prenom → sinon user.nom_prenom
  const nomComplet =
    name ||
    sessions?.nom_prenom ||
    user?.nom_prenom ||
    sessions?.user?.nom_prenom ||
    "Mandant";

  // "Bonjour, Monsieur Souangah" / "Bonsoir, Madame Souangah"
  const nomAffiche = formaterNom(nomComplet);
  const texteBienvenue = `${salutation}, ${titreCivilite} ${nomAffiche}`;

  /* ─────────────── VARIANTE ACCUEIL ─────────────── */
  if (isHome) {
    return (
      <View>
        <LinearGradient
          colors={[COLORS.navyDeep, COLORS.navy, COLORS.navyLight]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            styles.containerHome,
            { paddingTop: insets.top + 22 },
          ]}
        >
          <StatusBar
            barStyle="light-content"
            backgroundColor={COLORS.navyDeep}
          />

          {/* Image du bâtiment en bas à droite, fondue dans le bleu */}
          <Image
            source={IMAGE_MAISON}
            style={styles.image}
            resizeMode="cover"
          />
          <LinearGradient
            pointerEvents="none"
            colors={[COLORS.navyDeep, "rgba(7,29,69,0.55)", "rgba(7,29,69,0)"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.imageFonduGauche}
          />
          <LinearGradient
            pointerEvents="none"
            colors={["rgba(10,42,94,0.95)", "rgba(10,42,94,0)"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={styles.imageFonduHaut}
          />

          {/* Ligne : marque | séparateur | Mandant + Catégorie | cloche */}
          <View
            style={styles.topRow}
          >
            <BlocMarque />

            <View
              style={styles.separateur}
            />

            <View
              style={styles.pastilles}
            >
              <View
                style={styles.pastilleMandat}
              >
                <Ionicons
                  name="person"
                  size={12}
                  color={COLORS.white}
                />
                <Text
                  style={styles.pastilleMandatText}
                >
                  {role || "Mandant"}
                </Text>
              </View>

              {!!categorieAffichee && (
                <View
                  style={styles.pastilleCategorie}
                >
                  <Ionicons
                    name="star"
                    size={12}
                    color={COLORS.goldBright}
                  />
                  <Text
                    style={styles.pastilleCategorieText}
                    numberOfLines={1}
                  >
                    {categorieAffichee}
                  </Text>
                </View>
              )}
            </View>

            <Cloche
              count={compteurAffiche}
              onPress={handleNotif}
            />
          </View>

          {/* Espace en bas pour faire descendre le header */}
          <View
            style={styles.espaceBas}
          />

          {/* Trait doré en bas (vague) */}
          <LinearGradient
            pointerEvents="none"
            colors={[COLORS.gold, COLORS.goldBright, "rgba(242,182,50,0)"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.traitBas}
          />
        </LinearGradient>

        {/* Carte de bienvenue */}
        <View
          style={styles.bienvenue}
        >
          <LogoMaison
            color={COLORS.navy}
            fenetres={COLORS.gold}
            size={36}
          />

          <View
            style={styles.bienvenueTextes}
          >
            <Text
              style={styles.bienvenueTitre}
              numberOfLines={1}
            >
              {salutation},{" "}
              <Text
                style={styles.bienvenueNom}
              >
                {titreCivilite} {nomAffiche}
              </Text>
            </Text>
            <Text
              style={styles.bienvenueSous}
              numberOfLines={1}
            >
              Bienvenue sur votre espace immobilier
            </Text>
          </View>

          <View
            style={styles.bienvenueSeparateur}
          />

          <TouchableOpacity
            style={styles.supportBtn}
            onPress={onSupportPress}
            activeOpacity={0.8}
          >
            <Ionicons
              name="headset-outline"
              size={22}
              color={COLORS.navy}
            />
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  /* ─────────────── VARIANTE PAGE / BACK ─────────────── */
  return (
    <LinearGradient
      colors={[COLORS.navyDeep, COLORS.navy]}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={[
        styles.containerPage,
        { paddingTop: insets.top + 10 },
      ]}
    >
      <StatusBar
        barStyle="light-content"
        backgroundColor={COLORS.navyDeep}
      />

      <View
        pointerEvents="none"
        style={styles.halo}
      />

      <View
        style={styles.pageRow}
      >
        <View
          style={styles.sideSpace}
        >
          {afficherRetour ? (
            <GlassButton
              icon="chevron-back"
              onPress={handleBack}
            />
          ) : null}
        </View>

        <View
          style={styles.titleWrap}
        >
          <Text
            style={styles.title}
            numberOfLines={1}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              style={styles.subtitle}
              numberOfLines={1}
            >
              {subtitle}
            </Text>
          ) : null}
          <View
            style={styles.goldDash}
          />
        </View>

        <View
          style={[styles.sideSpace, styles.sideRight]}
        >
          {rightIcon ? (
            <GlassButton
              icon={rightIcon}
              onPress={onRightPress}
              size={32}
            />
          ) : null}
        </View>
      </View>
    </LinearGradient>
  );
}

/* ═══════════════ STYLES ═══════════════ */
const styles = StyleSheet.create({
  /* ───── Accueil : conteneur — DESCENDU ───── */
  containerHome: {
    paddingHorizontal: 14,
    paddingBottom: 36,
    minHeight: 138,
    overflow: "hidden",
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },

  /* Image du bâtiment */
  image: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: "62%",
    height: "78%",
  },
  imageFonduGauche: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: "62%",
    height: "78%",
  },
  imageFonduHaut: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: "62%",
    height: "78%",
  },

  /* Ligne du haut — bien organisée */
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
  },

  /* Marque */
  marque: { flexShrink: 1 },
  marqueLigne: { flexDirection: "row", alignItems: "center", gap: 6 },
  marqueTitre: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: "800",
    lineHeight: 19,
  },
  marquePay: { color: COLORS.gold },
  slogan: {
    color: COLORS.white,
    fontSize: 8,
    fontStyle: "italic",
    marginTop: 5,
  },
  sloganTrait: { height: 1.5, width: "70%", marginTop: 3, borderRadius: 1 },

  /* Séparateur vertical doré — centré sur la hauteur du bloc */
  separateur: {
    width: 1.5,
    height: 54,
    marginHorizontal: 10,
    backgroundColor: COLORS.gold,
    opacity: 0.85,
  },

  /* Pastilles Mandant / Catégorie — même largeur, alignées */
  pastilles: {
    gap: 6,
    alignItems: "stretch",
  },
  pastilleMandat: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    minWidth: 92,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: COLORS.gold,
  },
  pastilleMandatText: { color: COLORS.white, fontSize: 10, fontWeight: "800" },
  pastilleCategorie: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    minWidth: 92,
    maxWidth: 140,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: "rgba(7,29,69,0.55)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
  },
  pastilleCategorieText: { color: COLORS.white, fontSize: 10, fontWeight: "800" },

  /* Cloche — alignée en haut du bloc, pas collée */
  cloche: {
    marginLeft: "auto",
    paddingLeft: 8,
    paddingTop: 2,
    alignSelf: "flex-start",
  },
  clocheBadge: {
    position: "absolute",
    top: -2,
    right: -6,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 3,
    backgroundColor: COLORS.red,
    alignItems: "center",
    justifyContent: "center",
  },
  clocheBadgeText: { color: COLORS.white, fontSize: 9, fontWeight: "800" },

  /* Espace qui fait descendre le header */
  espaceBas: {
    height: 16,
  },

  /* Trait doré en bas */
  traitBas: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 4,
  },

  /* Logo maison : petites fenêtres */
  fenetres: {
    position: "absolute",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 2,
  },
  fenetre: { borderRadius: 1 },

  /* ───── Carte de bienvenue ───── */
  bienvenue: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginHorizontal: 12,
    marginTop: 10,
    padding: 12,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    ...Platform.select({
      android: { elevation: 4 },
      ios: {
        shadowColor: "#0A2A5E",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.12,
        shadowRadius: 10,
      },
    }),
  },
  bienvenueTextes: { flex: 1 },
  bienvenueTitre: { color: COLORS.navy, fontSize: 14 },
  bienvenueNom: { fontWeight: "800" },
  bienvenueSous: { color: "#5B6785", fontSize: 11, marginTop: 2 },
  bienvenueSeparateur: { width: 1.5, height: 34, backgroundColor: "#C9D6EE" },
  supportBtn: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: COLORS.softBlue,
    alignItems: "center",
    justifyContent: "center",
  },

  /* ───── Variante PAGE ───── */
  containerPage: {
    paddingHorizontal: 14,
    paddingBottom: 16,
    overflow: "hidden",
  },
  halo: {
    position: "absolute",
    width: 170,
    height: 170,
    top: -80,
    right: -50,
    borderRadius: 999,
    backgroundColor: "rgba(201,162,39,0.14)",
  },
  glassBtn: {
    backgroundColor: COLORS.glass,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  sideSpace: { width: 32, height: 32 },
  sideRight: { alignItems: "flex-end" },
  pageRow: { flexDirection: "row", alignItems: "center", minHeight: 34 },
  titleWrap: { flex: 1, alignItems: "center", paddingHorizontal: 6 },
  title: { color: COLORS.white, fontSize: 15, fontWeight: "800", letterSpacing: 0.2 },
  subtitle: { color: COLORS.muted, fontSize: 10, marginTop: 1 },
  goldDash: {
    width: 20,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: COLORS.gold,
    marginTop: 4,
  },
});