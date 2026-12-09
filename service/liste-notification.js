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

import Header from "../config/header";
import { useGlobalUser } from "../config/global-user";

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

const API_NOTIFICATIONS = "https://sidney-espace.sidneyespace.com/api/liste-notifications.php";

// "2026-12-08" + "14:32:00" -> "08/12/2026 à 14:32"
const formaterDateHeure = (date, heure) => {
  if (!date) return "—";
  const parts = String(date).split("-");
  if (parts.length !== 3) return String(date);
  return `${parts[2]}/${parts[1]}/${parts[0]} à ${String(heure || "").slice(0, 5)}`;
};

const iconeParType = (type) => {
  if (type === "reclamation") return { icon: "construct", bg: "#FEF3E2", fg: COLORS.orange };
  if (type === "versement") return { icon: "cash", bg: "#E8F5E9", fg: COLORS.green };
  if (type === "loyer") return { icon: "home", bg: "#EAF2FF", fg: COLORS.blue };
  return { icon: "notifications", bg: "#EEF1F6", fg: COLORS.navy };
};

export default function ListeNotification({ navigation }) {
  const { user } = useGlobalUser();

  const [liste, setListe] = useState([]);
  const [nonLues, setNonLues] = useState(0);
  const [chargement, setChargement] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // ─── CHARGER LA LISTE ───
  const charger = useCallback(async () => {
    if (!user?.matricule) {
      setChargement(false);
      setRefreshing(false);
      return;
    }
    try {
      const res = await fetch(`${API_NOTIFICATIONS}?mandant=${encodeURIComponent(user.matricule)}`);
      const data = await res.json().catch(() => null);
      if (data?.success) {
        setListe(data.notifications || []);
        setNonLues(data.non_lues || 0);
      } else {
        console.log("Erreur notifications :", data?.message);
      }
    } catch (e) {
      console.log("Erreur notifications :", e);
    } finally {
      setChargement(false);
      setRefreshing(false);
    }
  }, [user?.matricule]);

  useEffect(() => {
    charger();
  }, [charger]);

  // Recharger quand on revient sur l'écran
  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
      charger();
    });
    return unsubscribe;
  }, [navigation, charger]);

  // ─── CLIC SUR UNE NOTIF : marquer lue + ouvrir l'écran concerné ───
  const ouvrirNotif = async (n) => {
    const dejaLue = n.statut === "Lu";

    if (!dejaLue) {
      // Mise à jour immédiate à l'écran
      setListe((prev) =>
        prev.map((x) =>
          x.id === n.id ? { ...x, statut: "Lu" } : x
        )
      );
      setNonLues((v) => Math.max(0, v - 1));

      // Mise à jour en base
      try {
        const form = new FormData();
        form.append("action", "marquer_lu");
        form.append("notification_id", n.id);
        form.append("mandant", user.matricule);
        await fetch(API_NOTIFICATIONS, { method: "POST", body: form });
      } catch (e) {
        console.log("Erreur marquer lue :", e);
      }
    }

    if (n.type === "reclamation") {
      navigation.navigate("Travaux");
    }
  };

  return (
    <View
      style={styles.screen}
    >
      <Header
        variant="back"
        title="Notifications"
        onBackPress={() => navigation.goBack()}
      />

      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              charger();
            }}
          />
        }
      >
        {chargement ? (
          <ActivityIndicator
            color={COLORS.navy}
            style={styles.chargement}
          />
        ) : liste.length === 0 ? (
          <View
            style={styles.emptyCard}
          >
            <Ionicons
              name="notifications-off-outline"
              size={32}
              color={COLORS.grey}
            />
            <Text
              style={styles.emptyText}
            >
              Aucune notification pour le moment.
            </Text>
          </View>
        ) : (
          <View>
            <Text
              style={styles.compteur}
            >
              {nonLues > 0 ? `${nonLues} non lue${nonLues > 1 ? "s" : ""}` : "Tout est lu"}
            </Text>

            {liste.map((n) => {
              const styleIcone = iconeParType(n.type);
              const nonLue = n.statut !== "Lu";
              return (
                <TouchableOpacity
                  key={n.id}
                  style={[styles.card, nonLue && styles.cardNonLue]}
                  activeOpacity={0.85}
                  onPress={() => ouvrirNotif(n)}
                >
                  <View
                    style={[styles.icone, { backgroundColor: styleIcone.bg }]}
                  >
                    <Ionicons
                      name={styleIcone.icon}
                      size={18}
                      color={styleIcone.fg}
                    />
                  </View>
                  <View
                    style={styles.flex1}
                  >
                    <View
                      style={styles.cardTop}
                    >
                      <Text
                        style={styles.cardTitre}
                        numberOfLines={1}
                      >
                        {n.titre || "Notification"}
                      </Text>
                      {nonLue ? (
                        <View
                          style={styles.pastille}
                        />
                      ) : null}
                    </View>
                    <Text
                      style={styles.cardMessage}
                      numberOfLines={2}
                    >
                      {n.message || ""}
                    </Text>
                    <Text
                      style={styles.cardDate}
                    >
                      {formaterDateHeure(n.date, n.heure)}
                      {n.mandat ? ` • ${n.mandat}` : ""}
                    </Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={COLORS.grey}
                  />
                </TouchableOpacity>
              );
            })}
          </View>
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
    flex: 1,
    paddingHorizontal: 14,
    paddingTop: 14
  },
  chargement: {
    marginTop: 30
  },
  flex1: {
    flex: 1
  },
  compteur: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 10
  },
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E6EAF0"
  },
  cardNonLue: {
    borderColor: COLORS.navy,
    borderLeftWidth: 4
  },
  icone: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center"
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6
  },
  cardTitre: {
    flex: 1,
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: "800"
  },
  pastille: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.red
  },
  cardMessage: {
    color: "#334155",
    fontSize: 12,
    marginTop: 4,
    lineHeight: 17
  },
  cardDate: {
    color: COLORS.grey,
    fontSize: 11,
    marginTop: 6
  },
  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 20,
    alignItems: "center",
    marginTop: 10
  },
  emptyText: {
    color: COLORS.grey,
    fontSize: 12,
    marginTop: 8,
    textAlign: "center"
  },
  bottomSpace: {
    height: 24
  }
});