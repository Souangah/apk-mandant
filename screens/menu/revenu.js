import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Header from "../../config/header";

const COLORS = {
  navy: "#0A2A5E",
  blue: "#0B5ED7",
  grey: "#8A94A6",
  light: "#F2F4F7",
  white: "#FFFFFF"
};

// ─── DONNÉES : modifie ici tes revenus ───
const REVENUS = [
  { id: "1", bien: "Villa Cocody", locataire: "M. Koné", montant: "850 000 F", date: "04 Sept 2025", statut: "Payé" },
  { id: "2", bien: "Appartement Plateau", locataire: "Mme Diallo", montant: "600 000 F", date: "02 Sept 2025", statut: "Payé" },
  { id: "3", bien: "Studio Marcory", locataire: "-", montant: "350 000 F", date: "Sept 2025", statut: "En attente" }
];

// ─── FILTRES : ajoute ou retire des filtres ici ───
const FILTRES = ["Tous", "Payé", "En attente"];

export default function Revenus() {
  const [filtre, setFiltre] = useState("Tous");

  const liste = filtre === "Tous" ? REVENUS : REVENUS.filter((r) => r.statut === filtre);

  return (
    <View style={styles.screen}>
      {/* HEADER */}
      <Header title="Mes Revenus" showBack={false} rightIcon="download-outline" />

      {/* CONTENU (feuille blanche qui chevauche le header) */}
      <View style={styles.sheet}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>

          {/* CARTE TOTAL */}
          <View style={styles.totalCard}>
            <Text style={styles.totalLabel}>Total encaissé – Septembre</Text>
            <Text style={styles.totalAmount}>1 450 000 F CFA</Text>
            <View style={styles.totalRow}>
              <Text style={styles.totalSmall}>Attendu : 1 800 000 F</Text>
              <Text style={styles.totalSmall}>Restant : 350 000 F</Text>
            </View>
          </View>

          {/* FILTRES */}
          <View style={styles.filterRow}>
            {FILTRES.map((f) => (
              <TouchableOpacity
                key={f}
                style={[styles.chip, filtre === f && styles.chipActive]}
                onPress={() => setFiltre(f)}
              >
                <Text style={[styles.chipText, filtre === f && styles.chipTextActive]}>{f}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* LISTE DES REVENUS */}
          {liste.map((item) => (
            <View key={item.id} style={styles.card}>
              <View style={styles.icon}>
                <Ionicons name="cash" size={20} color={COLORS.blue} />
              </View>

              <View style={styles.flex1}>
                <Text style={styles.bien}>{item.bien}</Text>
                <Text style={styles.locataire}>{item.locataire} • {item.date}</Text>
              </View>

              <View style={styles.right}>
                <Text style={styles.montant}>{item.montant}</Text>
                <Text style={[styles.statut, item.statut !== "Payé" && styles.statutAttente]}>
                  {item.statut}
                </Text>
              </View>
            </View>
          ))}

          {/* BOUTON */}
          <TouchableOpacity style={styles.btn}>
            <Text style={styles.btnText}>Télécharger le relevé</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.navy },

  // Feuille blanche arrondie
  sheet: {
    flex: 1,
    backgroundColor: COLORS.light,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -16
  },
  content: { padding: 16, paddingBottom: 24 },
  flex1: { flex: 1 },

  // Carte total
  totalCard: { backgroundColor: COLORS.navy, borderRadius: 16, padding: 18 },
  totalLabel: { color: "#CBD5E1" },
  totalAmount: { color: COLORS.white, fontSize: 26, fontWeight: "900", marginTop: 6 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 10 },
  totalSmall: { color: "#CBD5E1", fontSize: 12 },

  // Filtres
  filterRow: { flexDirection: "row", gap: 8, marginVertical: 16 },
  chip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: COLORS.white },
  chipActive: { backgroundColor: COLORS.blue },
  chipText: { fontWeight: "700", color: COLORS.grey },
  chipTextActive: { color: COLORS.white },

  // Carte revenu
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 10
  },
  icon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#EAF2FF",
    alignItems: "center",
    justifyContent: "center"
  },
  bien: { fontWeight: "800", color: COLORS.navy },
  locataire: { color: COLORS.grey, fontSize: 12, marginTop: 2 },
  right: { alignItems: "flex-end" },
  montant: { fontWeight: "800", color: COLORS.navy },
  statut: {
    fontSize: 11,
    fontWeight: "700",
    color: "#1E8E3E",
    backgroundColor: "#E6F4EA",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    marginTop: 4,
    overflow: "hidden"
  },
  statutAttente: { color: "#E67E22", backgroundColor: "#FEF3E2" },

  // Bouton
  btn: { backgroundColor: COLORS.blue, borderRadius: 12, paddingVertical: 14, alignItems: "center", marginTop: 10 },
  btnText: { color: COLORS.white, fontWeight: "800" }
});