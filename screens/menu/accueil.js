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
  RefreshControl
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Header from "../../config/header";
import { useGlobalUser } from "../../config/global-user";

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

export default function Accueil({ navigation }) {
  const { user } = useGlobalUser();

  const [periode, setPeriode] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
  const [patrimoine, setPatrimoine] = useState(null);
  const [revenus, setRevenus] = useState(null);
  const [versement, setVersement] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const chargerAccueil = useCallback(async () => {
    if (!user?.matricule && !user?.nom_prenom) {
      setChargement(false);
      setRefreshing(false);
      return;
    }

    try {
      const base = `matricule=${encodeURIComponent(user.matricule || "")}&nom_prenom=${encodeURIComponent(user.nom_prenom || "")}`;

      // ─── 3 API en parallèle ───
      const [resPatrimoine, resRevenus, resVersement] = await Promise.all([
        fetch(`${API_PATRIMOINE}?${base}`),
        fetch(`${API_REVENUS}?${base}&periode=${encodeURIComponent(periode)}`),
        fetch(`${API_VERSEMENT}?${base}`)
      ]);

      const dataPatrimoine = await resPatrimoine.json();
      const dataRevenus = await resRevenus.json();
      const dataVersement = await resVersement.json();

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

  // Mois précédent (-1) / suivant (+1)
  const changerPeriode = (delta) => {
    const [a, m] = periode.split("-").map(Number);
    const d = new Date(a, m - 1 + delta, 1);
    setChargement(true);
    setPeriode(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  };

  return (
    <View
      style={styles.screen}
    >
      {/* ───── HEADER ───── */}
      <Header
        variant="home"
        role="Mandant"
        badgeLabel="Client VIP"
        notifCount={2}
        onNotifPress={() => navigation.navigate("Travaux")}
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
        {/* ───── CARTE REVENU = MONTANT DES LOYERS DE LA PÉRIODE ───── */}
        <View
          style={styles.cardNavy}
        >
          <View
            style={styles.cardTop}
          >
            <View
              style={styles.coin}
            >
              <Ionicons
                name="cash"
                size={20}
                color={COLORS.white}
              />
            </View>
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
                    size={15}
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
                >
                  <Ionicons
                    name="chevron-forward"
                    size={15}
                    color={COLORS.white}
                  />
                </TouchableOpacity>
              </View>

              {chargement ? (
                <ActivityIndicator
                  color={COLORS.white}
                  style={{ alignSelf: "flex-start", marginTop: 6 }}
                />
              ) : (
                <Text
                  style={styles.cardAmount}
                >
                  {Number(revenus?.total_attendu || 0).toLocaleString("fr-FR")} F CFA
                </Text>
              )}

              <Text
                style={styles.cardSub}
              >
                {revenus?.nombre_loyers || 0} loyer(s) • Payé : {Number(revenus?.total_paye || 0).toLocaleString("fr-FR")} F • Reste : {Number(revenus?.total_reste || 0).toLocaleString("fr-FR")} F
              </Text>
            </View>
          </View>
        </View>

        {/* ───── MON PATRIMOINE - SCROLL HORIZONTAL ───── */}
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
            ].map((s) => (
              <TouchableOpacity
                key={s.label}
                style={styles.statItem}
                activeOpacity={0.8}
                onPress={() => navigation.navigate("Patrimoine")}
              >
                <View
                  style={[styles.statIcon, { backgroundColor: s.bg }]}
                >
                  <Ionicons
                    name={s.icon}
                    size={18}
                    color={s.color}
                  />
                </View>
                <Text
                  style={styles.statValue}
                >
                  {s.value}
                </Text>
                <Text
                  style={styles.statLabel}
                  numberOfLines={2}
                >
                  {s.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* ───── DERNIER VERSEMENT ───── */}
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
                size={18}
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
              size={16}
              color={COLORS.grey}
            />
          </TouchableOpacity>
        )}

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
    paddingHorizontal: 14,
    paddingTop: 0
  },
  flex1: {
    flex: 1
  },

  /* Carte revenu */
  cardNavy: {
    backgroundColor: COLORS.navy,
    borderRadius: 14,
    padding: 13,
    marginTop: 6,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    elevation: 4,
    shadowColor: "#0A2A5E",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10
  },
  coin: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.gold,
    alignItems: "center",
    justifyContent: "center"
  },
  cardLabel: {
    color: "#CBD5E1",
    fontSize: 11
  },
  periodRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 2
  },
  periodText: {
    color: COLORS.white,
    fontWeight: "700",
    fontSize: 12
  },
  cardAmount: {
    color: COLORS.white,
    fontSize: 19,
    fontWeight: "900",
    marginTop: 2
  },
  cardSub: {
    color: "#CBD5E1",
    fontSize: 11,
    marginTop: 2
  },

  /* Sections */
  sectionTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.navy,
    marginTop: 16,
    marginBottom: 8
  },

  /* Patrimoine - horizontal */
  statsRow: {
    flexDirection: "row",
    gap: 8,
    paddingRight: 4
  },
  statItem: {
    width: 96,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 5,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E6EAF0"
  },
  statIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center"
  },
  statValue: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.navy,
    marginTop: 4
  },
  statLabel: {
    fontSize: 10,
    color: COLORS.grey,
    textAlign: "center",
    marginTop: 1
  },

  /* Versement - petite carte : montant + date + periode */
  versementCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 11,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: "#E6EAF0"
  },
  versementIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.green,
    alignItems: "center",
    justifyContent: "center"
  },
  versementAmount: {
    color: COLORS.navy,
    fontSize: 15,
    fontWeight: "900"
  },
  versementDate: {
    color: COLORS.grey,
    fontSize: 11,
    marginTop: 1
  },
  versementPeriode: {
    color: COLORS.navy,
    fontSize: 11,
    fontWeight: "700",
    marginTop: 1
  },

  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 13,
    alignItems: "center"
  },
  emptyText: {
    color: COLORS.grey,
    fontSize: 12
  },
  bottomSpace: {
    height: 16
  }
});