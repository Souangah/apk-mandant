import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Linking
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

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
  green: "#2E7D32",
  red: "#C62828"
};

const API_FACTURES = "https://sidney-espace.sidneyespace.com/api/factures-en-attente.php";
const API_FACTURE_PDF = "https://sidney-espace.sidneyespace.com/api/facture-pdf.php";

// "2026-12-11 10:30:00" -> "11/12/2026 à 10:30"
const formaterDateHeure = (date) => {
  if (!date) return "—";
  const d = String(date);
  const datePart = d.slice(0, 10).split("-");
  if (datePart.length !== 3) return d;
  return `${datePart[2]}/${datePart[1]}/${datePart[0]} à ${d.slice(11, 16)}`;
};

// "100000" / "100000.00" -> "100 000"
const formaterMontant = (montant) => {
  const n = Number(String(montant ?? "").replace(/[^0-9.-]/g, ""));
  if (isNaN(n)) return "—";
  return n.toLocaleString("fr-FR", { maximumFractionDigits: 0 });
};

// Quantité : 1.00 -> "1", 1.50 -> "1,5"
const formaterQuantite = (q) => {
  const n = Number(String(q ?? "").replace(/[^0-9.-]/g, ""));
  if (isNaN(n)) return "1";
  return Number.isInteger(n) ? String(n) : String(n).replace(".", ",");
};

// ── Une ligne du détail : Désignation | Qté × Prix | Sous-total ──
function LigneDetail({ ligne, dernier }) {
  return (
    <View style={[styles.ligneDetail, dernier && styles.ligneDetailDerniere]}>
      <Text style={styles.ligneDetailDesignation} numberOfLines={2}>
        {ligne.designation || "—"}
      </Text>
      <Text style={styles.ligneDetailQte} numberOfLines={1}>
        {formaterQuantite(ligne.quantite)} × {formaterMontant(ligne.prix_vente)}
      </Text>
      <Text style={styles.ligneDetailTotal} numberOfLines={1}>
        {formaterMontant(ligne.sous_total)} F
      </Text>
    </View>
  );
}

// ── Une ligne de total : Label ........ Montant ──
function LigneTotal({ label, montant, gras, dernier }) {
  return (
    <View style={[styles.ligneTotal, dernier && styles.ligneTotalDerniere]}>
      <Text style={[styles.ligneTotalLabel, gras && styles.ligneTotalGras]}>{label}</Text>
      <Text style={[styles.ligneTotalMontant, gras && styles.ligneTotalGras]}>
        {formaterMontant(montant)} F
      </Text>
    </View>
  );
}

// ── Une facture : carte dépliable ──
function CarteFacture({ facture, ouverte, onToggle, matricule }) {
  const lignes = Array.isArray(facture.lignes) ? facture.lignes : [];

  // ── Ouvre la facture PDF directement dans le web ──
  const voirFacture = () => {
    const url =
      `${API_FACTURE_PDF}` +
      `?numero_facture=${encodeURIComponent(facture.numero_facture)}` +
      `&matricule=${encodeURIComponent(matricule || "")}`;
    Linking.openURL(url);
  };

  return (
    <View style={styles.carte}>
      {/* En-tête : cliquable pour ouvrir / fermer le détail */}
      <TouchableOpacity
        style={styles.carteEntete}
        activeOpacity={0.85}
        onPress={onToggle}
      >
        <View style={styles.carteIconBox}>
          <Ionicons name="receipt-outline" size={16} color={COLORS.gold} />
        </View>
        <View style={styles.carteTitreBloc}>
          <Text style={styles.carteNumero} numberOfLines={1}>
            {facture.numero_facture}
          </Text>
          <Text style={styles.carteRef} numberOfLines={1}>
            Réf : {facture.ref || "—"}
          </Text>
        </View>
        <View style={styles.carteMontantBloc}>
          <Text style={styles.carteMontant}>
            {formaterMontant(facture.montant_TTC)} F
          </Text>
          <Text style={styles.carteMontantLabel}>TTC</Text>
        </View>
        <Ionicons
          name={ouverte ? "chevron-up" : "chevron-down"}
          size={16}
          color={COLORS.grey}
        />
      </TouchableOpacity>

      {/* Mandat : intitulé + numéro */}
      <View style={styles.carteMandat}>
        <Ionicons name="briefcase-outline" size={12} color={COLORS.grey} />
        <Text style={styles.carteMandatTexte} numberOfLines={1}>
          {facture.mandat_intitule || facture.mandat || "—"}
        </Text>
        <Text style={styles.carteMandatNumero} numberOfLines={1}>
          {facture.mandat || ""}
        </Text>
      </View>

      {/* ── DÉTAIL DÉPLIÉ ── */}
      {ouverte ? (
        <View style={styles.detailBloc}>
          {/* En-tête du tableau */}
          <View style={styles.detailEntete}>
            <Text style={styles.detailEnteteGauche}>Désignation</Text>
            <Text style={styles.detailEnteteCentre}>Qté × Prix</Text>
            <Text style={styles.detailEnteteDroite}>Total</Text>
          </View>

          {lignes.length === 0 ? (
            <Text style={styles.detailVide}>Aucun détail pour cette facture.</Text>
          ) : (
            lignes.map((ligne, index) => (
              <LigneDetail
                key={`${facture.numero_facture}-${index}`}
                ligne={ligne}
                dernier={index === lignes.length - 1}
              />
            ))
          )}

          {/* Totaux */}
          <View style={styles.totauxBloc}>
            <LigneTotal label="Montant HT" montant={facture.montant_HT} />
            <LigneTotal label="TVA" montant={facture.TVA} />
            <LigneTotal label="Remise" montant={facture.remise} />
            <LigneTotal label="Autre taxe" montant={facture.autre_taxe} />
            <LigneTotal label="Montant TTC" montant={facture.montant_TTC} gras dernier />
          </View>
        </View>
      ) : null}

      {/* ── BOUTON VOIR FACTURE : ouvre le PDF dans le web ── */}
      <TouchableOpacity
        style={styles.btnVoirFacture}
        activeOpacity={0.85}
        onPress={voirFacture}
      >
        <Ionicons name="document-text-outline" size={16} color={COLORS.white} />
        <Text style={styles.btnVoirFactureTexte}>Voir facture</Text>
        <Ionicons name="open-outline" size={14} color={COLORS.white} />
      </TouchableOpacity>

      {/* Pied : date + état */}
      <View style={styles.cartePied}>
        <View style={styles.carteMeta}>
          <Ionicons name="calendar-outline" size={12} color={COLORS.grey} />
          <Text style={styles.carteMetaTexte} numberOfLines={1}>
            {formaterDateHeure(facture.date_heure)}
          </Text>
        </View>
        <View style={styles.badgeAttente}>
          <View style={styles.pointAttente} />
          <Text style={styles.badgeAttenteTexte}>En attente</Text>
        </View>
      </View>
    </View>
  );
}

export default function FacturesEnAttente({ navigation }) {
  const { user } = useGlobalUser();
  const [factures, setFactures] = useState([]);
  const [factureOuverte, setFactureOuverte] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState("");

  const chargerFactures = useCallback(async () => {
    if (!user?.matricule) {
      setChargement(false);
      setRefreshing(false);
      return;
    }

    try {
      const res = await fetch(
        `${API_FACTURES}?matricule=${encodeURIComponent(user.matricule)}`
      );
      const data = await res.json().catch(() => ({}));
      if (data.success) {
        setFactures(data.factures || []);
        setMessage("");
      } else {
        setMessage(data.message || "Erreur lors du chargement.");
      }
    } catch (e) {
      console.log("Erreur factures :", e);
      setMessage("Erreur de connexion. Réessayez.");
    } finally {
      setChargement(false);
      setRefreshing(false);
    }
  }, [user?.matricule]);

  useEffect(() => {
    chargerFactures();
  }, [chargerFactures]);

  // Total TTC des factures en attente
  const totalTTC = factures.reduce((somme, f) => {
    const n = Number(String(f.montant_TTC ?? "").replace(/[^0-9.-]/g, ""));
    return somme + (isNaN(n) ? 0 : n);
  }, 0);

  return (
    <View style={styles.screen}>
      <Header
        variant="back"
        title="Factures en attente"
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
              chargerFactures();
            }}
          />
        }
      >
        {chargement ? (
          <ActivityIndicator color={COLORS.navy} style={{ marginTop: 30 }} />
        ) : (
          <View style={styles.content}>
            {/* ── RÉSUMÉ HORIZONTAL ── */}
            <View style={styles.resumeCard}>
              <View style={styles.resumeBloc}>
                <Text style={styles.resumeValeur}>{factures.length}</Text>
                <Text style={styles.resumeLabel}>Facture(s)</Text>
              </View>
              <View style={styles.resumeSeparateur} />
              <View style={styles.resumeBloc}>
                <Text style={styles.resumeValeur}>
                  {formaterMontant(totalTTC)} F
                </Text>
                <Text style={styles.resumeLabel}>Total TTC en attente</Text>
              </View>
            </View>

            {message ? (
              <View style={styles.messageBox}>
                <Ionicons name="alert-circle-outline" size={16} color={COLORS.red} />
                <Text style={styles.messageTexte}>{message}</Text>
              </View>
            ) : null}

            {factures.length === 0 && !message ? (
              <View style={styles.vide}>
                <Ionicons name="receipt-outline" size={36} color={COLORS.grey} />
                <Text style={styles.videTitre}>Aucune facture en attente</Text>
                <Text style={styles.videTexte}>
                  Toutes vos factures ont été traitées.
                </Text>
              </View>
            ) : (
              factures.map((facture) => (
                <CarteFacture
                  key={facture.numero_facture}
                  facture={facture}
                  ouverte={factureOuverte === facture.numero_facture}
                  matricule={user?.matricule}
                  onToggle={() =>
                    setFactureOuverte((prev) =>
                      prev === facture.numero_facture ? null : facture.numero_facture
                    )
                  }
                />
              ))
            )}

            <View style={styles.bottomSpace} />
          </View>
        )}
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
    padding: 12,
    paddingBottom: 8
  },

  // Résumé horizontal : Nombre | Total
  resumeCard: {
    backgroundColor: COLORS.navy,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10
  },
  resumeBloc: {
    flex: 1,
    alignItems: "center"
  },
  resumeSeparateur: {
    width: 1,
    height: 30,
    backgroundColor: "rgba(255,255,255,0.25)"
  },
  resumeValeur: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: "800"
  },
  resumeLabel: {
    color: "rgba(255,255,255,0.75)",
    fontSize: 10,
    fontWeight: "600",
    marginTop: 2,
    textAlign: "center"
  },

  // Message erreur
  messageBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#FDECEA",
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginBottom: 10
  },
  messageTexte: {
    flex: 1,
    color: COLORS.red,
    fontSize: 12,
    fontWeight: "600",
    lineHeight: 16
  },

  // Vide
  vide: {
    alignItems: "center",
    paddingVertical: 30
  },
  videTitre: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: "800",
    marginTop: 8
  },
  videTexte: {
    color: COLORS.grey,
    fontSize: 11.5,
    fontWeight: "600",
    marginTop: 4,
    textAlign: "center"
  },

  // Carte facture
  carte: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8
  },
  carteEntete: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },
  carteIconBox: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: "#FDF6E3",
    alignItems: "center",
    justifyContent: "center"
  },
  carteTitreBloc: {
    flex: 1
  },
  carteNumero: {
    color: COLORS.navy,
    fontSize: 12.5,
    fontWeight: "800"
  },
  carteRef: {
    color: COLORS.grey,
    fontSize: 10.5,
    fontWeight: "600",
    marginTop: 1
  },
  carteMontantBloc: {
    alignItems: "flex-end"
  },
  carteMontant: {
    color: COLORS.navy,
    fontSize: 12.5,
    fontWeight: "800"
  },
  carteMontantLabel: {
    color: COLORS.grey,
    fontSize: 9.5,
    fontWeight: "700"
  },

  // Mandat : intitulé + numéro
  carteMandat: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 7
  },
  carteMandatTexte: {
    flex: 1,
    color: COLORS.greyDark,
    fontSize: 11,
    fontWeight: "700"
  },
  carteMandatNumero: {
    color: COLORS.grey,
    fontSize: 10,
    fontWeight: "600"
  },

  // Détail déplié
  detailBloc: {
    marginTop: 9,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#EEF1F5"
  },
  detailEntete: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: "#EEF1F5"
  },
  detailEnteteGauche: {
    flex: 1.6,
    color: COLORS.grey,
    fontSize: 9.5,
    fontWeight: "800",
    textTransform: "uppercase"
  },
  detailEnteteCentre: {
    flex: 1,
    color: COLORS.grey,
    fontSize: 9.5,
    fontWeight: "800",
    textTransform: "uppercase",
    textAlign: "center"
  },
  detailEnteteDroite: {
    flex: 0.8,
    color: COLORS.grey,
    fontSize: 9.5,
    fontWeight: "800",
    textTransform: "uppercase",
    textAlign: "right"
  },
  ligneDetail: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: "#EEF1F5"
  },
  ligneDetailDerniere: {
    borderBottomWidth: 0
  },
  ligneDetailDesignation: {
    flex: 1.6,
    color: COLORS.navy,
    fontSize: 11.5,
    fontWeight: "600",
    lineHeight: 15
  },
  ligneDetailQte: {
    flex: 1,
    color: COLORS.greyDark,
    fontSize: 11,
    fontWeight: "600",
    textAlign: "center"
  },
  ligneDetailTotal: {
    flex: 0.8,
    color: COLORS.navy,
    fontSize: 11.5,
    fontWeight: "800",
    textAlign: "right"
  },
  detailVide: {
    color: COLORS.grey,
    fontSize: 11.5,
    fontWeight: "600",
    paddingVertical: 8,
    textAlign: "center"
  },

  // Totaux
  totauxBloc: {
    marginTop: 8,
    backgroundColor: COLORS.light,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4
  },
  ligneTotal: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: "#E6EAF0"
  },
  ligneTotalDerniere: {
    borderBottomWidth: 0
  },
  ligneTotalLabel: {
    flex: 1,
    color: COLORS.greyDark,
    fontSize: 11,
    fontWeight: "600"
  },
  ligneTotalMontant: {
    color: COLORS.navy,
    fontSize: 11.5,
    fontWeight: "700"
  },
  ligneTotalGras: {
    fontWeight: "800",
    color: COLORS.navy
  },

  // Bouton voir facture
  btnVoirFacture: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    backgroundColor: COLORS.blue,
    borderRadius: 10,
    paddingVertical: 9,
    marginTop: 9
  },
  btnVoirFactureTexte: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: "800"
  },

  // Pied : date + état
  cartePied: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 8,
    paddingTop: 7,
    borderTopWidth: 1,
    borderTopColor: "#EEF1F5"
  },
  carteMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    flex: 1
  },
  carteMetaTexte: {
    color: COLORS.greyDark,
    fontSize: 10.5,
    fontWeight: "600"
  },
  badgeAttente: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#FEF3E2",
    borderRadius: 12,
    paddingVertical: 3,
    paddingHorizontal: 8
  },
  pointAttente: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.gold
  },
  badgeAttenteTexte: {
    color: COLORS.navy,
    fontSize: 10,
    fontWeight: "700"
  },

  bottomSpace: {
    height: 12
  }
});