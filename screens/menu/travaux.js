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

// ─── DONNÉES : modifie ici tes travaux ───
const TRAVAUX = [
  { id: "1", titre: "Fuite d'eau – Salle de bain", bien: "Villa Cocody", cout: "85 000 F", statut: "En cours", date: "05 Sept 2025", color: "#E67E22" },
  { id: "2", titre: "Réparation climatisation", bien: "Appartement Plateau", cout: "120 000 F", statut: "Terminé", date: "28 Août 2025", color: "#1E8E3E" },
  { id: "3", titre: "Peinture salon", bien: "Studio Marcory", cout: "60 000 F", statut: "En attente", date: "10 Sept 2025", color: "#8A94A6" }
];

// ─── FILTRES : ajoute ou retire des filtres ici ───
const FILTRES = ["Tous", "En cours", "Terminé", "En attente"];

export default function Travaux() {
  const [filtre, setFiltre] = useState("Tous");

  const liste = filtre === "Tous" ? TRAVAUX : TRAVAUX.filter((t) => t.statut === filtre);

  return (
    <View style={styles.screen}>
      {/* HEADER */}
      <Header title="Travaux" showBack={false} />

      {/* CONTENU (feuille blanche qui chevauche le header) */}
      <View style={styles.sheet}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          <Text style={styles.sub}>Suivez les interventions sur vos biens</Text>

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

          {/* LISTE DES TRAVAUX */}
          {liste.map((t) => (
            <View key={t.id} style={styles.card}>
              <View style={styles.cardTop}>
                <Text style={styles.titre}>{t.titre}</Text>
                <Text style={[styles.statut, { color: t.color }]}>{t.statut}</Text>
              </View>

              <Text style={styles.bien}>{t.bien} • {t.date}</Text>

              <View style={styles.cardBottom}>
                <Text style={styles.cout}>Coût : {t.cout}</Text>
                <TouchableOpacity style={styles.detailBtn}>
                  <Text style={styles.detailText}>Détails</Text>
                  <Ionicons name="chevron-forward" size={16} color={COLORS.blue} />
                </TouchableOpacity>
              </View>
            </View>
          ))}

          {/* BOUTON */}
          <TouchableOpacity style={styles.btn}>
            <Ionicons name="add" size={20} color={COLORS.white} />
            <Text style={styles.btnText}>Nouvelle demande</Text>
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

  sub: { color: COLORS.grey },

  // Filtres
  filterRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginVertical: 14 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: COLORS.white },
  chipActive: { backgroundColor: COLORS.blue },
  chipText: { fontWeight: "700", color: COLORS.grey, fontSize: 12 },
  chipTextActive: { color: COLORS.white },

  // Carte travaux
  card: { backgroundColor: COLORS.white, borderRadius: 14, padding: 14, marginBottom: 10 },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 },
  titre: { flex: 1, fontWeight: "800", color: COLORS.navy },
  statut: {
    fontSize: 11,
    fontWeight: "800",
    backgroundColor: COLORS.light,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    overflow: "hidden"
  },
  bien: { color: COLORS.grey, fontSize: 12, marginTop: 6 },
  cardBottom: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 10 },
  cout: { fontWeight: "800", color: COLORS.navy },
  detailBtn: { flexDirection: "row", alignItems: "center" },
  detailText: { color: COLORS.blue, fontWeight: "700" },

  // Bouton
  btn: {
    backgroundColor: COLORS.blue,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
    marginTop: 8
  },
  btnText: { color: COLORS.white, fontWeight: "800" }
});