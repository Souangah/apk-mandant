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

import { useGlobalUser } from "../../config/global-user";

const COLORS = {
  navy: "#0A2A5E",
  blue: "#0B5ED7",
  gold: "#D9A441",
  grey: "#8A94A6",
  light: "#F2F4F7",
  white: "#FFFFFF",
  green: "#2E7D32"
};

const API_VERSEMENTS = "https://sidney-espace.sidneyespace.com/api/versement.php";

export default function Versement({ navigation }) {
  const { user } = useGlobalUser();

  const [versements, setVersements] = useState([]);
  const [totalVerse, setTotalVerse] = useState(0);
  const [chargement, setChargement] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const chargerVersements = useCallback(async () => {
    if (!user?.matricule && !user?.nom_prenom) {
      setChargement(false);
      setRefreshing(false);
      return;
    }

    try {
      const base = `matricule=${encodeURIComponent(user.matricule || "")}&nom_prenom=${encodeURIComponent(user.nom_prenom || "")}`;
      const res = await fetch(`${API_VERSEMENTS}?${base}`);
      const data = await res.json();

      if (data.success) {
        setVersements(data.versements || []);
        setTotalVerse(data.total_verse || 0);
      } else {
        console.log("Erreur versements :", data.message, data.error);
      }
    } catch (e) {
      console.log("Erreur versements :", e);
    } finally {
      setChargement(false);
      setRefreshing(false);
    }
  }, [user?.matricule, user?.nom_prenom]);

  useEffect(() => {
    chargerVersements();
  }, [chargerVersements]);

  return (
    <View
      style={styles.screen}
    >
      {/* ───── BOUTON RETOUR ───── */}
      <View
        style={styles.topBar}
      >
        <TouchableOpacity
          style={styles.btnRetour}
          onPress={() => navigation.goBack()}
        >
          <Ionicons
            name="chevron-back"
            size={18}
            color={COLORS.navy}
          />
          <Text
            style={styles.btnRetourText}
          >
            Retour
          </Text>
        </TouchableOpacity>
        <Text
          style={styles.topBarTitle}
        >
          Mes versements
        </Text>
        <View
          style={styles.topBarSpacer}
        />
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              chargerVersements();
            }}
          />
        }
      >
        {/* ───── TOTAL VERSÉ ───── */}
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
                name="wallet"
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
                Total versé
              </Text>
              {chargement ? (
                <ActivityIndicator
                  color={COLORS.white}
                  style={{ alignSelf: "flex-start", marginTop: 6 }}
                />
              ) : (
                <Text
                  style={styles.cardAmount}
                >
                  {Number(totalVerse || 0).toLocaleString("fr-FR")} F CFA
                </Text>
              )}
              <Text
                style={styles.cardSub}
              >
                {versements.length} versement(s)
              </Text>
            </View>
          </View>
        </View>

        {/* ───── LISTE ───── */}
        <Text
          style={styles.sectionTitle}
        >
          Mes versements
        </Text>

        {chargement ? (
          <ActivityIndicator
            color={COLORS.navy}
          />
        ) : versements.length === 0 ? (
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
          versements.map((v) => (
            <View
              key={v.numero}
              style={styles.versementCard}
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
                  {Number(v.montant_total || 0).toLocaleString("fr-FR")} F CFA
                </Text>
                <Text
                  style={styles.versementDate}
                >
                  {v.date}
                </Text>
                <Text
                  style={styles.versementPeriode}
                >
                  {v.periode}
                </Text>
              </View>
              <View
                style={styles.succesBadge}
              >
                <Ionicons
                  name="checkmark-circle"
                  size={12}
                  color={COLORS.green}
                />
                <Text
                  style={styles.succesText}
                >
                  {v.etat}
                </Text>
              </View>
            </View>
          ))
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
    paddingTop: 8
  },
  flex1: {
    flex: 1
  },

  /* Barre retour */
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingTop: 44,
    paddingBottom: 6,
    backgroundColor: COLORS.light
  },
  btnRetour: {
    flexDirection: "row",
    alignItems: "center",
    gap: 1,
    backgroundColor: COLORS.white,
    paddingVertical: 5,
    paddingHorizontal: 6,
    paddingRight: 10,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#E6EAF0"
  },
  btnRetourText: {
    color: COLORS.navy,
    fontWeight: "700",
    fontSize: 12
  },
  topBarTitle: {
    color: COLORS.navy,
    fontSize: 14,
    fontWeight: "800"
  },
  topBarSpacer: {
    width: 72
  },

  /* Carte total */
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

  /* Carte versement : montant + date + periode */
  versementCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 11,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 8,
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
  succesBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "#E8F5E9",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10
  },
  succesText: {
    color: COLORS.green,
    fontSize: 10,
    fontWeight: "800"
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