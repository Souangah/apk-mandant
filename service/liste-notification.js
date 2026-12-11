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
  RefreshControl
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInRight,
  ZoomIn,
  Easing,
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  withDelay
} from "react-native-reanimated";

import Header from "../config/header";
import { useGlobalUser } from "../config/global-user";

const COLORS = {
  navy: "#0A2A5E",
  navyDeep: "#071D45",
  blue: "#0B5ED7",
  gold: "#D9A441",
  grey: "#8A94A6",
  light: "#F2F4F7",
  white: "#FFFFFF",
  orange: "#E67E22",
  green: "#2E7D32",
  red: "#E53935",
  border: "#E6EAF0",
  textSecondary: "#64748B"
};

// 1 SEULE API : afficher + lire
const API_NOTIFICATION = "https://sidney-espace.sidneyespace.com/api/liste-notification.php";

const formaterDateHeure = (date, heure) => {
  if (!date) return "—";
  const parts = String(date).split("-");
  if (parts.length !== 3) return String(date);
  return `${parts[2]}/${parts[1]}/${parts[0]} · ${String(heure || "").slice(0, 5)}`;
};

const iconeParType = (type) => {
  switch (type) {
    case "reclamation":
      return { icon: "construct", bg: "#FEF3E2", fg: COLORS.orange };
    case "versement":
      return { icon: "cash", bg: "#E8F5E9", fg: COLORS.green };
    case "loyer":
      return { icon: "home", bg: "#EAF2FF", fg: COLORS.blue };
    default:
      return { icon: "notifications", bg: "#EEF1F6", fg: COLORS.navy };
  }
};

const estNonLu = (n) => String(n?.statut || "").toLowerCase() !== "lu";

/* ════════════════════════════════════════════
   ANIMATIONS
   ════════════════════════════════════════════ */

// ── Compteur qui défile (JS pur) ──
function useCompteAnime(cible, duree = 800) {
  const [valeur, setValeur] = useState(0);
  const courante = useRef(0);

  useEffect(() => {
    const debut = courante.current;
    const fin = Number(cible) || 0;
    const t0 = Date.now();
    let raf;

    const tick = () => {
      const p = Math.min((Date.now() - t0) / duree, 1);
      const ease = 1 - Math.pow(1 - p, 3);
      const v = Math.round(debut + (fin - debut) * ease);
      courante.current = v;
      setValeur(v);
      if (p < 1) {
        raf = requestAnimationFrame(tick);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [cible, duree]);

  return valeur;
}

// ── Cloche qui sonne (se secoue, pause, recommence) ──
function ClocheAnimee({ actif }) {
  const rotation = useSharedValue(0);

  useEffect(() => {
    if (!actif) {
      rotation.value = withTiming(0, { duration: 200 });
      return;
    }
    rotation.value = withRepeat(
      withSequence(
        withTiming(16, { duration: 90 }),
        withTiming(-16, { duration: 160 }),
        withTiming(11, { duration: 130 }),
        withTiming(-11, { duration: 130 }),
        withTiming(5, { duration: 100 }),
        withTiming(0, { duration: 90 }),
        withDelay(2200, withTiming(0, { duration: 1 }))
      ),
      -1,
      false
    );
  }, [actif]);

  const styleAnime = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }]
  }));

  return (
    <Animated.View style={styleAnime}>
      <Ionicons name="notifications" size={18} color={COLORS.white} />
    </Animated.View>
  );
}

// ── Pastille « non lu » qui pulse ──
function PointPulse({ style }) {
  const echelle = useSharedValue(1);

  useEffect(() => {
    echelle.value = withRepeat(
      withTiming(1.6, { duration: 900, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );
  }, []);

  const styleAnime = useAnimatedStyle(() => ({
    transform: [{ scale: echelle.value }],
    opacity: 1.5 - echelle.value * 0.6
  }));

  return <Animated.View style={[style, styleAnime]} />;
}

// ── Badge « Nouveau » qui respire ──
function BadgeRespire({ children, style }) {
  const echelle = useSharedValue(1);

  useEffect(() => {
    echelle.value = withRepeat(
      withTiming(1.09, { duration: 800, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );
  }, []);

  const styleAnime = useAnimatedStyle(() => ({
    transform: [{ scale: echelle.value }]
  }));

  return <Animated.View style={[style, styleAnime]}>{children}</Animated.View>;
}

// ── Icône qui flotte (écran vide) ──
function IconeFlottante({ children, style }) {
  const decalage = useSharedValue(0);

  useEffect(() => {
    decalage.value = withRepeat(
      withTiming(-8, { duration: 1400, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );
  }, []);

  const styleAnime = useAnimatedStyle(() => ({
    transform: [{ translateY: decalage.value }]
  }));

  return <Animated.View style={[style, styleAnime]}>{children}</Animated.View>;
}

// ── Bloc squelette qui pulse ──
function Squelette({ largeur = "100%", hauteur = 12, rayon = 6, style }) {
  const opacite = useSharedValue(0.4);

  useEffect(() => {
    opacite.value = withRepeat(
      withTiming(1, { duration: 800, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );
  }, []);

  const styleAnime = useAnimatedStyle(() => ({ opacity: opacite.value }));

  return (
    <Animated.View
      style={[
        { width: largeur, height: hauteur, borderRadius: rayon, backgroundColor: "#DDE3EC" },
        styleAnime,
        style
      ]}
    />
  );
}

// ── Fausse carte de chargement ──
function CarteSquelette({ index }) {
  return (
    <Animated.View
      entering={FadeInDown.delay(index * 90).springify().damping(15)}
      style={styles.card}
    >
      <Squelette largeur={34} hauteur={34} rayon={17} style={{ marginRight: 10 }} />
      <View style={styles.cardContent}>
        <Squelette largeur="55%" hauteur={11} />
        <Squelette largeur="95%" hauteur={9} style={{ marginTop: 7 }} />
        <Squelette largeur="70%" hauteur={9} style={{ marginTop: 5 }} />
        <Squelette largeur="40%" hauteur={8} style={{ marginTop: 8 }} />
      </View>
    </Animated.View>
  );
}

/* ════════════════════════════════════════════
   ÉCRAN
   ════════════════════════════════════════════ */

export default function ListeNotification({ navigation }) {
  const { user } = useGlobalUser();

  const matricule = user?.matricule || user?.id || user?.mandant || user?.numero || "";

  const [liste, setListe] = useState([]);
  const [nonLues, setNonLues] = useState(0);
  const [chargement, setChargement] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const totalAnime = useCompteAnime(liste.length, 700);
  const nonLuesAnime = useCompteAnime(nonLues, 700);

  // ─── 1 SEUL APPEL : affiche + lit ───
  const chargerEtLire = useCallback(async () => {
    if (!matricule) {
      console.log("matricule vide, user =", user);
      setChargement(false);
      setRefreshing(false);
      return;
    }
    try {
      const url = `${API_NOTIFICATION}?mandant=${encodeURIComponent(matricule)}&lire=1`;
      console.log("Notification URL :", url);
      const res = await fetch(url, { method: "GET", headers: { Accept: "application/json" } });
      const texte = await res.text();
      console.log("Notification brute :", texte.slice(0, 500));
      const data = JSON.parse(texte);
      if (data?.success) {
        const notifications = data.notifications || [];
        setListe(notifications);
        // Nombre de non lues tel que renvoyé par l'API (avant lecture)
        setNonLues(notifications.filter(estNonLu).length);
      } else {
        console.log("Erreur notifications :", data?.message);
      }
    } catch (e) {
      console.log("Erreur notifications :", e);
    } finally {
      setChargement(false);
      setRefreshing(false);
    }
  }, [matricule]);

  // À l'ouverture : 1 seul appel
  useEffect(() => {
    if (!matricule) return;
    chargerEtLire();
  }, [matricule, chargerEtLire]);

  return (
    <View style={styles.screen}>
      <Header
        variant="back"
        title="Notifications"
        onBackPress={() => navigation.goBack()}
      />

      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              chargerEtLire();
            }}
            colors={[COLORS.navy]}
            tintColor={COLORS.navy}
          />
        }
      >
        {chargement ? (
          <View>
            <Squelette hauteur={58} rayon={13} style={{ marginBottom: 14 }} />
            {[0, 1, 2, 3].map((i) => (
              <CarteSquelette key={i} index={i} />
            ))}
          </View>
        ) : liste.length === 0 ? (
          <Animated.View
            entering={ZoomIn.springify().damping(14)}
            style={styles.emptyCard}
          >
            <IconeFlottante style={styles.emptyIcon}>
              <Ionicons
                name="notifications-off-outline"
                size={28}
                color={COLORS.gold}
              />
            </IconeFlottante>
            <Animated.Text
              entering={FadeInDown.delay(200).duration(400)}
              style={styles.emptyTitre}
            >
              Aucune notification
            </Animated.Text>
            <Animated.Text
              entering={FadeInDown.delay(320).duration(400)}
              style={styles.emptyText}
            >
              Tu seras alerté ici dès qu'il y aura une nouveauté concernant tes biens.
            </Animated.Text>
          </Animated.View>
        ) : (
          <>
            <Animated.View entering={FadeInDown.springify().damping(15)}>
              <LinearGradient
                colors={[COLORS.navyDeep, COLORS.navy]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.bandeau}
              >
                <View style={styles.bandeauLeft}>
                  <View style={styles.bandeauIcon}>
                    <ClocheAnimee actif={nonLues > 0} />
                  </View>
                  <View>
                    <Text style={styles.bandeauTitre}>
                      {totalAnime} notification{liste.length > 1 ? "s" : ""}
                    </Text>
                    <Text style={styles.bandeauSous}>
                      {nonLues > 0
                        ? `${nonLuesAnime} non lue${nonLues > 1 ? "s" : ""}`
                        : "Tout est à jour"}
                    </Text>
                  </View>
                </View>

                {nonLues > 0 ? (
                  <BadgeRespire style={styles.bandeauBadge}>
                    <Text style={styles.bandeauBadgeText}>Nouveau</Text>
                  </BadgeRespire>
                ) : (
                  <View style={[styles.bandeauBadge, styles.bandeauBadgeOk]}>
                    <Text style={styles.bandeauBadgeText}>À jour</Text>
                  </View>
                )}
              </LinearGradient>
            </Animated.View>

            <Animated.Text
              entering={FadeIn.delay(250).duration(400)}
              style={styles.sectionTitre}
            >
              Récentes
            </Animated.Text>

            {liste.map((n, index) => {
              const styleIcone = iconeParType(n.type);
              const nonLu = estNonLu(n);
              const key = n.id || `notif-${index}`;
              // Cascade plafonnée pour que les longues listes restent rapides
              const delai = 300 + Math.min(index, 8) * 80;

              return (
                <Animated.View
                  key={key}
                  entering={FadeInRight.delay(delai).springify().damping(15)}
                  style={[styles.card, nonLu && styles.cardNonLu]}
                >
                  {nonLu && (
                    <Animated.View
                      entering={FadeIn.delay(delai + 250).duration(500)}
                      style={styles.barreNonLu}
                    />
                  )}

                  <Animated.View
                    entering={ZoomIn.delay(delai + 100).springify().damping(12)}
                    style={[styles.icone, { backgroundColor: styleIcone.bg }]}
                  >
                    <Ionicons
                      name={styleIcone.icon}
                      size={16}
                      color={styleIcone.fg}
                    />
                  </Animated.View>

                  <View style={styles.cardContent}>
                    <View style={styles.cardHeader}>
                      <Text
                        style={[styles.cardTitre, nonLu && styles.cardTitreNonLu]}
                        numberOfLines={1}
                      >
                        {n.titre || "Notification"}
                      </Text>
                      {nonLu && <PointPulse style={styles.pointNonLu} />}
                    </View>

                    <Text style={styles.cardMessage} numberOfLines={2}>
                      {n.message || ""}
                    </Text>

                    <View style={styles.cardMeta}>
                      <Ionicons
                        name="time-outline"
                        size={11}
                        color={COLORS.grey}
                      />
                      <Text style={styles.cardDate}>
                        {formaterDateHeure(n.date, n.heure)}
                      </Text>

                      {/* ─── SIGNAL LU / NON LU ─── */}
                      {nonLu ? (
                        <View style={styles.badgeNonLu}>
                          <View style={styles.dotNonLu} />
                          <Text style={styles.badgeNonLuText}>Non lu</Text>
                        </View>
                      ) : (
                        <View style={styles.badgeLu}>
                          <Ionicons
                            name="checkmark-done"
                            size={11}
                            color={COLORS.green}
                          />
                          <Text style={styles.badgeLuText}>Lu</Text>
                        </View>
                      )}
                    </View>
                  </View>
                </Animated.View>
              );
            })}
          </>
        )}

        <View style={styles.bottomSpace} />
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
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 24
  },
  bandeau: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 13,
    paddingVertical: 11,
    paddingHorizontal: 12,
    marginBottom: 14
  },
  bandeauLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9
  },
  bandeauIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center"
  },
  bandeauTitre: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "800"
  },
  bandeauSous: {
    color: "#CBD5E1",
    fontSize: 10.5,
    marginTop: 1
  },
  bandeauBadge: {
    backgroundColor: COLORS.gold,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 16
  },
  bandeauBadgeOk: {
    backgroundColor: "rgba(255,255,255,0.2)"
  },
  bandeauBadgeText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: "700"
  },
  sectionTitre: {
    color: COLORS.navy,
    fontSize: 12.5,
    fontWeight: "800",
    marginBottom: 8,
    letterSpacing: 0.3
  },
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: "#0A2A5E",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
    overflow: "hidden"
  },
  cardNonLu: {
    backgroundColor: "#F8FAFF",
    borderColor: "#D6E4FF"
  },
  barreNonLu: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
    backgroundColor: COLORS.blue
  },
  icone: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10
  },
  cardContent: {
    flex: 1
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 2
  },
  cardTitre: {
    color: COLORS.navy,
    fontSize: 12.5,
    fontWeight: "700",
    flex: 1
  },
  cardTitreNonLu: {
    fontWeight: "800"
  },
  pointNonLu: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: COLORS.blue,
    marginLeft: 6
  },
  cardMessage: {
    color: COLORS.textSecondary,
    fontSize: 11.5,
    lineHeight: 16,
    marginBottom: 6
  },
  cardMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    flexWrap: "wrap"
  },
  cardDate: {
    color: COLORS.grey,
    fontSize: 10.5
  },

  /* ─── Signal Lu / Non lu ─── */
  badgeLu: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "#E8F5E9",
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 8,
    marginLeft: 5
  },
  badgeLuText: {
    color: COLORS.green,
    fontSize: 10,
    fontWeight: "700"
  },
  badgeNonLu: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "#EAF2FF",
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 8,
    marginLeft: 5
  },
  dotNonLu: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: COLORS.blue
  },
  badgeNonLuText: {
    color: COLORS.blue,
    fontSize: 10,
    fontWeight: "700"
  },

  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    paddingVertical: 28,
    paddingHorizontal: 22,
    alignItems: "center",
    marginTop: 20,
    borderWidth: 1,
    borderColor: COLORS.border
  },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#FDF3DD",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12
  },
  emptyTitre: {
    color: COLORS.navy,
    fontSize: 14.5,
    fontWeight: "800",
    marginBottom: 6
  },
  emptyText: {
    color: COLORS.grey,
    fontSize: 12,
    textAlign: "center",
    lineHeight: 18
  },
  bottomSpace: {
    height: 14
  }
});