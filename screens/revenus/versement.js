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
  RefreshControl,
  Alert,
  Linking
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { useGlobalUser } from "../../config/global-user";

const COLORS = {
  navy: "#0A2A5E",
  blue: "#0B5ED7",
  gold: "#D9A441",
  grey: "#8A94A6",
  text: "#1F2A44",
  light: "#F2F4F7",
  white: "#FFFFFF",
  border: "#E6EAF0",
  green: "#2E7D32",
  greenSoft: "#E8F5E9",
  red: "#D93025",
  orange: "#E65100",
  purple: "#6A3FD6",
  blueSoft: "#EAF2FF"
};

const API_VERSEMENTS = "https://sidney-espace.sidneyespace.com/api/historique-versement.php";
const API_FACTURE = "https://sidney-espace.sidneyespace.com/api/facture-versement.php";

const formaterMontant = (v) =>
  String(Math.round(Number(v) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

/* ─── Même bloc que dans revenu.js ───
   libellé + montant - frais = total */
function BlocDetailVersement({
  titre,
  lignes,
  couleur,
  signe = "",
  afficherFrais = false
}) {
  if (!lignes || lignes.length === 0) return null;

  const total = lignes.reduce((s, l) => {
    const montant = Number(l.montant) || 0;
    const frais = Number(l.frais) || 0;
    const totalLigne = l.total !== undefined && l.total !== null ? Number(l.total) : montant - frais;
    return s + (totalLigne || 0);
  }, 0);
  const totalMontant = lignes.reduce((s, l) => s + (Number(l.montant) || 0), 0);
  const totalFrais = lignes.reduce((s, l) => s + (Number(l.frais) || 0), 0);

  return (
    <View
      style={styles.blocDetail}
    >
      <Text
        style={[styles.blocDetailTitre, { color: couleur }]}
      >
        {titre}
      </Text>

      {lignes.map((l, i) => {
        const montantLigne = Number(l.montant) || 0;
        const fraisLigne = Number(l.frais) || 0;
        const totalLigne = l.total !== undefined && l.total !== null ? Number(l.total) : montantLigne - fraisLigne;
        return (
          <View
            key={`${l.libelle}-${i}`}
            style={styles.ligneProduit}
          >
            <View
              style={styles.detailLigne}
            >
              <View
                style={[styles.detailDot, { backgroundColor: couleur }]}
              />
              <Text
                style={styles.detailLabel}
                numberOfLines={1}
              >
                {l.libelle}
              </Text>
              <Text
                style={[styles.detailValeur, { color: couleur }]}
              >
                {signe}{formaterMontant(totalLigne)} F
              </Text>
            </View>
            {afficherFrais && (
              <View
                style={styles.sousLigne}
              >
                <Text
                  style={styles.sousLigneText}
                >
                  Montant : {formaterMontant(montantLigne)} F
                </Text>
                <Text
                  style={styles.sousLigneText}
                >
                  - Frais : {formaterMontant(fraisLigne)} F
                </Text>
              </View>
            )}
          </View>
        );
      })}

      <View
        style={styles.blocDetailTotal}
      >
        <Text
          style={styles.blocDetailTotalLabel}
        >
          Total {titre.toLowerCase()}
        </Text>
        <Text
          style={[styles.blocDetailTotalValeur, { color: couleur }]}
        >
          {signe}{formaterMontant(total)} F
        </Text>
      </View>
      {afficherFrais && totalFrais > 0 && (
        <Text
          style={styles.blocDetailSousTotal}
        >
          dont montant {formaterMontant(totalMontant)} F - frais {formaterMontant(totalFrais)} F
        </Text>
      )}
    </View>
  );
}

export default function Versement({ navigation }) {
  const { user } = useGlobalUser();

  const [versements, setVersements] = useState([]);
  const [totalVerse, setTotalVerse] = useState(0);
  const [totalFrais, setTotalFrais] = useState(0);
  const [versementOuvert, setVersementOuvert] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [ouvertureFacture, setOuvertureFacture] = useState(null);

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
        setTotalFrais(data.total_frais || 0);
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

  /* ─── Ouverture de la facture directement en web (navigateur) ───
     L'API facture-versement.php renvoie le PDF en "inline" :
     le navigateur l'affiche directement. */
  const ouvrirFacture = useCallback(async (v) => {
    if (ouvertureFacture) return;

    // historique-versement.php renvoie `operation_id` (et `numero` = transaction.numero)
    const operationId = v.operation_id || v.numero;

    if (!operationId || String(operationId) === "undefined" || String(operationId) === "null") {
      Alert.alert("Facture", "Aucune facture disponible pour ce versement.");
      return;
    }

    const url = `${API_FACTURE}?id=${encodeURIComponent(operationId)}&matricule=${encodeURIComponent(user?.matricule || "")}&nom_prenom=${encodeURIComponent(user?.nom_prenom || "")}`;

    setOuvertureFacture(v.numero);

    try {
      await Linking.openURL(url);
    } catch (e) {
      console.log("Erreur ouverture facture :", e);
      Alert.alert("Facture", "Impossible d'ouvrir la facture. Vérifiez votre connexion et réessayez.");
    } finally {
      setOuvertureFacture(null);
    }
  }, [ouvertureFacture, user?.matricule, user?.nom_prenom]);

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
              <Text
                style={styles.cardSub}
              >
                Frais de versement · {formaterMontant(totalFrais)} F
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
          versements.map((v) => {
            const d = v.detail || {};
            const aUnDetail =
              (d.charge_fixe || []).length > 0 ||
              (d.charge_mandant || []).length > 0 ||
              (d.produit || []).length > 0 ||
              (d.charge_exceptionnelle || []).length > 0 ||
              (d.appel_loyer || []).length > 0 ||
              (d.regule_charge || []).length > 0;
            const ouvert = versementOuvert === v.numero;
            const enOuverture = ouvertureFacture === v.numero;
            // Le bouton existe si on a un id à envoyer
            const aUneFacture = !!(v.operation_id || v.numero);

            return (
              <View
                key={v.numero}
                style={styles.versementCard}
              >
                <TouchableOpacity
                  style={styles.versementTop}
                  activeOpacity={0.8}
                  onPress={() => setVersementOuvert(ouvert ? null : v.numero)}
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
                  <Ionicons
                    name={ouvert ? "chevron-up" : "chevron-down"}
                    size={14}
                    color={COLORS.grey}
                  />
                </TouchableOpacity>

                {/* ───── BOUTON FACTURE (ouvre le PDF dans le navigateur) ───── */}
                {aUneFacture ? (
                  <TouchableOpacity
                    style={[
                      styles.btnFacture,
                      !!ouvertureFacture && styles.btnFactureDisabled
                    ]}
                    activeOpacity={0.8}
                    disabled={!!ouvertureFacture}
                    onPress={() => ouvrirFacture(v)}
                  >
                    {enOuverture ? (
                      <ActivityIndicator
                        size="small"
                        color={COLORS.white}
                      />
                    ) : (
                      <Ionicons
                        name="document-text"
                        size={14}
                        color={COLORS.white}
                      />
                    )}
                    <Text
                      style={styles.btnFactureText}
                    >
                      {enOuverture ? "Ouverture..." : "Voir la facture"}
                    </Text>
                  </TouchableOpacity>
                ) : null}

                {ouvert && (
                  <View
                    style={styles.versementDetail}
                  >
                    {aUnDetail ? (
                      <>
                        <BlocDetailVersement
                          titre="Charges fixes"
                          lignes={d.charge_fixe}
                          couleur={COLORS.orange}
                          signe="- "
                        />
                        <BlocDetailVersement
                          titre="Charges mandant"
                          lignes={d.charge_mandant}
                          couleur={COLORS.red}
                          signe="- "
                        />
                        <BlocDetailVersement
                          titre="Produits"
                          lignes={d.produit}
                          couleur={COLORS.green}
                          signe="+ "
                          afficherFrais={true}
                        />
                        <BlocDetailVersement
                          titre="Charges exceptionnelles"
                          lignes={d.charge_exceptionnelle}
                          couleur={COLORS.red}
                          signe="- "
                        />
                        <BlocDetailVersement
                          titre="Appels de loyer"
                          lignes={d.appel_loyer}
                          couleur={COLORS.blue}
                          signe="+ "
                          afficherFrais={true}
                        />
                        <BlocDetailVersement
                          titre="Régularisations de charges"
                          lignes={d.regule_charge}
                          couleur={COLORS.purple}
                          signe="- "
                        />

                        {/* Frais de versement */}
                        <View
                          style={styles.detailLigne}
                        >
                          <View
                            style={[styles.detailDot, { backgroundColor: COLORS.orange }]}
                          />
                          <Text
                            style={styles.detailLabel}
                          >
                            Frais de versement
                          </Text>
                          <Text
                            style={[styles.detailValeur, { color: COLORS.orange }]}
                          >
                            {formaterMontant(v.frais)} F
                          </Text>
                        </View>
                      </>
                    ) : (
                      <Text
                        style={styles.emptyText}
                      >
                        Aucun détail pour ce versement.
                      </Text>
                    )}
                  </View>
                )}
              </View>
            );
          })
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
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#E6EAF0"
  },
  versementTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10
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

  /* Bouton facture */
  btnFacture: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 10,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.blue
  },
  btnFactureDisabled: {
    opacity: 0.6
  },
  btnFactureText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: "800"
  },

  /* ─── Détail — même chose que revenu.js ─── */
  versementDetail: {
    paddingTop: 10,
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 10
  },
  blocDetail: {
    gap: 4,
    paddingTop: 6
  },
  blocDetailTitre: {
    fontSize: 11,
    fontWeight: "800",
    marginBottom: 2
  },
  blocDetailTotal: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 5,
    marginTop: 2
  },
  blocDetailTotalLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.text
  },
  blocDetailTotalValeur: {
    fontSize: 12,
    fontWeight: "800"
  },
  blocDetailSousTotal: {
    fontSize: 10,
    color: COLORS.grey,
    textAlign: "right"
  },
  ligneProduit: {
    gap: 1
  },
  sousLigne: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingLeft: 15,
    paddingBottom: 3
  },
  sousLigneText: {
    fontSize: 10,
    color: COLORS.grey
  },
  detailLigne: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 2
  },
  detailDot: {
    width: 7,
    height: 7,
    borderRadius: 4
  },
  detailLabel: {
    flex: 1,
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.grey
  },
  detailValeur: {
    fontSize: 12,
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