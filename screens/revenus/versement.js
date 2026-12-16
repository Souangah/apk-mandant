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
  blueSoft: "#EAF2FF",
  redSoft: "#FDECEA"
};

const API_VERSEMENTS = "https://sidney-espace.sidneyespace.com/api/historique-versement.php";
const API_FACTURE = "https://sidney-espace.sidneyespace.com/api/facture-versement.php";
const API_FICHE = "https://sidney-espace.sidneyespace.com/api/fiche-occupation.php";

const formaterMontant = (v) =>
  String(Math.round(Number(v) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

// "Octobre 2026" ou "10|2026" ou "10/2026" -> "10|2026"
const periodeVersValeur = (periode) => {
  const p = String(periode || "").trim();
  if (!p) return "";
  if (p.includes("|")) return p;
  if (/^\d{1,2}[\/\-]\d{4}$/.test(p)) {
    const [m, a] = p.split(/[\/\-]/);
    return `${parseInt(m, 10)}|${a}`;
  }
  const moisFr = {
    janvier: 1, fevrier: 2, février: 2, mars: 3, avril: 4, mai: 5, juin: 6,
    juillet: 7, aout: 8, août: 8, septembre: 9, octobre: 10, novembre: 11, decembre: 12, décembre: 12
  };
  const parts = p.toLowerCase().split(/\s+/);
  if (parts.length >= 2) {
    const m = moisFr[parts[0]];
    const a = parseInt(parts[1], 10);
    if (m && a) return `${m}|${a}`;
  }
  return "";
};

// ✅ Ligne « Frais versement » : retirée du détail affiché au mandant
//    (« Frais versement », « Frais de versement », « FRAIS VERSEMENT »… quelle que soit l'écriture)
const estFraisVersement = (libelle) => {
  const t = String(libelle || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
  return /^frais (de |du )?versements?$/.test(t);
};

const sansFraisVersement = (lignes) => (lignes || []).filter((l) => !estFraisVersement(l?.libelle));

// Total d'un bloc : somme des montants (ou du champ total si présent)
const totalBloc = (lignes) =>
  (lignes || []).reduce((s, l) => {
    if (l.total !== undefined && l.total !== null) return s + (Number(l.total) || 0);
    return s + (Number(l.montant) || 0);
  }, 0);

const MOIS_COURTS = ["", "JAN", "FÉV", "MAR", "AVR", "MAI", "JUIN", "JUIL", "AOÛT", "SEPT", "OCT", "NOV", "DÉC"];

// Pastille date à gauche de la carte : « OCT / 2026 »
const pastillePeriode = (periode) => {
  const val = periodeVersValeur(periode);
  if (!val) return { mois: "—", annee: "" };
  const [m, a] = val.split("|");
  return { mois: MOIS_COURTS[parseInt(m, 10)] || "—", annee: a || "" };
};

// Année utilisée pour regrouper la liste
const anneeVersement = (v) => {
  const m = String(v.periode || "").match(/\d{4}/) || String(v.date || "").match(/\d{4}/);
  return m ? m[0] : "Autres";
};

const groupesParAnnee = (liste) => {
  const groupes = [];
  liste.forEach((v) => {
    const annee = anneeVersement(v);
    let g = groupes.find((x) => x.annee === annee);
    if (!g) {
      g = { annee, versements: [] };
      groupes.push(g);
    }
    g.versements.push(v);
  });
  return groupes;
};

const montantLigne = (l) =>
  l.total !== undefined && l.total !== null ? Number(l.total) || 0 : Number(l.montant) || 0;

/* ─── Sous-bloc : titre + sous-total, puis les lignes ─── */
function BlocDetailVersement({ titre, lignes, couleur, signe = "" }) {
  if (!lignes || lignes.length === 0) return null;
  const total = totalBloc(lignes);

  return (
    <View style={styles.blocDetail}>
      <View style={styles.blocEntete}>
        <View style={[styles.blocBarre, { backgroundColor: couleur }]} />
        <Text style={styles.blocTitre}>{titre}</Text>
        <Text style={[styles.blocSousTotal, { color: couleur }]}>
          {signe}{formaterMontant(total)} F
        </Text>
      </View>

      {lignes.map((l, i) => (
        <View
          key={`${l.libelle}-${i}`}
          style={[styles.detailLigne, i === lignes.length - 1 && styles.detailLigneDerniere]}
        >
          <Text style={styles.detailLabel} numberOfLines={2}>
            {l.libelle}
          </Text>
          <Text style={styles.detailValeur}>
            {signe}{formaterMontant(montantLigne(l))} F
          </Text>
        </View>
      ))}
    </View>
  );
}

/* ─── Section du détail : Recettes / Charges déduites ─── */
function SectionDetail({ titre, icone, couleur, fond, children }) {
  return (
    <View style={[styles.section, { borderLeftColor: couleur }]}>
      <View style={styles.sectionEntete}>
        <View style={[styles.sectionIcone, { backgroundColor: fond }]}>
          <Ionicons name={icone} size={14} color={couleur} />
        </View>
        <Text style={[styles.sectionTitre, { color: couleur }]}>{titre}</Text>
      </View>
      {children}
    </View>
  );
}

/* ─── Bouton d'action compact (Facture / Fiche) ─── */
function BoutonAction({ icone, libelle, couleur, fond, enCours, desactive, onPress }) {
  return (
    <TouchableOpacity
      style={[styles.btnAction, { backgroundColor: fond }, desactive && styles.btnDisabled]}
      activeOpacity={0.8}
      disabled={desactive}
      onPress={onPress}
    >
      {enCours ? (
        <ActivityIndicator size="small" color={couleur} />
      ) : (
        <Ionicons name={icone} size={15} color={couleur} />
      )}
      <Text style={[styles.btnActionText, { color: couleur }]} numberOfLines={1}>
        {enCours ? "Ouverture..." : libelle}
      </Text>
    </TouchableOpacity>
  );
}

export default function Versement({ navigation }) {
  const { user } = useGlobalUser();

  const [versements, setVersements] = useState([]);
  const [totalVerse, setTotalVerse] = useState(0);
  const [versementOuvert, setVersementOuvert] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [ouvertureFacture, setOuvertureFacture] = useState(null);
  const [ouvertureFiche, setOuvertureFiche] = useState(null);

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

  /* ─── Ouverture de la facture directement en web (navigateur) ─── */
  const ouvrirFacture = useCallback(async (v) => {
    if (ouvertureFacture) return;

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

  /* ─── FICHE D'OCCUPATION : même PDF que le fichier web,
         pour la période du versement concerné ─── */
  const ouvrirFicheOccupation = useCallback(async (v) => {
    if (ouvertureFiche) return;

    const periodeValeur = periodeVersValeur(v.periode);
    if (!periodeValeur) {
      Alert.alert("Fiche d'occupation", "Période du versement introuvable.");
      return;
    }

    const mandat = v.mandat || v.mandat_numero || v.numero_mandat || "";

    const url = `${API_FICHE}?matricule=${encodeURIComponent(user?.matricule || "")}`
      + `&periode=${encodeURIComponent(periodeValeur)}`
      + (mandat ? `&mandat=${encodeURIComponent(mandat)}` : "");

    setOuvertureFiche(v.numero);

    try {
      await Linking.openURL(url);
    } catch (e) {
      console.log("Erreur ouverture fiche :", e);
      Alert.alert("Fiche d'occupation", "Impossible d'ouvrir la fiche d'occupation. Vérifiez votre connexion et réessayez.");
    } finally {
      setOuvertureFiche(null);
    }
  }, [ouvertureFiche, user?.matricule]);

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
        {/* ───── 1. EN-TÊTE : TOTAL VERSÉ ───── */}
        <View style={styles.cardNavy}>
          <View style={styles.cardTop}>
            <View style={styles.coin}>
              <Ionicons name="wallet" size={20} color={COLORS.navy} />
            </View>
            <View style={styles.flex1}>
              <Text style={styles.cardLabel}>Total versé</Text>
              {chargement ? (
                <ActivityIndicator color={COLORS.white} style={{ alignSelf: "flex-start", marginTop: 6 }} />
              ) : (
                <Text style={styles.cardAmount}>
                  {formaterMontant(totalVerse)} <Text style={styles.cardDevise}>F CFA</Text>
                </Text>
              )}
            </View>
          </View>

          {!chargement && (
            <View style={styles.cardStats}>
              <View style={styles.cardStat}>
                <Text style={styles.cardStatValeur}>{versements.length}</Text>
                <Text style={styles.cardStatLabel}>versement(s)</Text>
              </View>
              <View style={styles.cardStatSep} />
              <View style={styles.cardStat}>
                <Text style={styles.cardStatValeur} numberOfLines={1}>
                  {versements[0]?.periode || "—"}
                </Text>
                <Text style={styles.cardStatLabel}>dernière période</Text>
              </View>
            </View>
          )}
        </View>

        {/* ───── 2. LISTE GROUPÉE PAR ANNÉE ───── */}
        {chargement ? (
          <ActivityIndicator color={COLORS.navy} style={{ marginTop: 24 }} />
        ) : versements.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="file-tray-outline" size={30} color={COLORS.grey} />
            <Text style={styles.emptyText}>Aucun versement reçu pour le moment.</Text>
          </View>
        ) : (
          groupesParAnnee(versements).map((groupe) => (
            <View key={groupe.annee}>
              <View style={styles.anneeEntete}>
                <Text style={styles.anneeTitre}>{groupe.annee}</Text>
                <View style={styles.anneeLigne} />
                <Text style={styles.anneeNb}>{groupe.versements.length}</Text>
              </View>

              {groupe.versements.map((v) => {
                // ✅ Détail sans la ligne « Frais versement » (ni affichée, ni comptée)
                const brut = v.detail || {};
                const d = {
                  charge_fixe: sansFraisVersement(brut.charge_fixe),
                  charge_mandant: sansFraisVersement(brut.charge_mandant),
                  produit: sansFraisVersement(brut.produit),
                  charge_exceptionnelle: sansFraisVersement(brut.charge_exceptionnelle),
                  appel_loyer: sansFraisVersement(brut.appel_loyer),
                  regule_charge: sansFraisVersement(brut.regule_charge)
                };
                const aDesRecettes = d.produit.length > 0 || d.appel_loyer.length > 0;
                const aDesCharges =
                  d.charge_fixe.length > 0 ||
                  d.charge_mandant.length > 0 ||
                  d.charge_exceptionnelle.length > 0 ||
                  d.regule_charge.length > 0;
                const aUnDetail = aDesRecettes || aDesCharges;

                const ouvert = versementOuvert === v.numero;
                const aUneFacture = !!(v.operation_id || v.numero);
                const aUneFiche = !!periodeVersValeur(v.periode);
                const pastille = pastillePeriode(v.periode);

                return (
                  <View key={v.numero} style={styles.versementCard}>
                    {/* En-tête de la carte */}
                    <TouchableOpacity
                      style={styles.versementTop}
                      activeOpacity={0.8}
                      onPress={() => setVersementOuvert(ouvert ? null : v.numero)}
                    >
                      <View style={styles.pastille}>
                        <Text style={styles.pastilleMois}>{pastille.mois}</Text>
                        <Text style={styles.pastilleAnnee}>{pastille.annee}</Text>
                      </View>

                      <View style={styles.flex1}>
                        <Text style={styles.versementPeriode} numberOfLines={1}>
                          {v.periode || "Période inconnue"}
                        </Text>
                        <Text style={styles.versementAmount}>
                          {formaterMontant(v.montant_total)} <Text style={styles.versementDevise}>F CFA</Text>
                        </Text>
                        {!!v.date && (
                          <View style={styles.versementDateLigne}>
                            <Ionicons name="calendar-outline" size={11} color={COLORS.grey} />
                            <Text style={styles.versementDate}>Versé le {v.date}</Text>
                          </View>
                        )}
                      </View>

                      {!!v.etat && (
                        <View style={styles.succesBadge}>
                          <Ionicons name="checkmark-circle" size={12} color={COLORS.green} />
                          <Text style={styles.succesText}>{v.etat}</Text>
                        </View>
                      )}
                    </TouchableOpacity>

                    {/* Actions côte à côte */}
                    {(aUneFacture || aUneFiche) && (
                      <View style={styles.actions}>
                        {aUneFacture && (
                          <BoutonAction
                            icone="document-text-outline"
                            libelle="Facture"
                            couleur={COLORS.blue}
                            fond={COLORS.blueSoft}
                            enCours={ouvertureFacture === v.numero}
                            desactive={!!ouvertureFacture}
                            onPress={() => ouvrirFacture(v)}
                          />
                        )}
                        {aUneFiche && (
                          <BoutonAction
                            icone="clipboard-outline"
                            libelle="Fiche d'occupation"
                            couleur={COLORS.navy}
                            fond={COLORS.light}
                            enCours={ouvertureFiche === v.numero}
                            desactive={!!ouvertureFiche}
                            onPress={() => ouvrirFicheOccupation(v)}
                          />
                        )}
                      </View>
                    )}

                    {/* Détail dépliable */}
                    {ouvert && (
                      <View style={styles.versementDetail}>
                        {aUnDetail ? (
                          <>
                            {aDesRecettes && (
                              <SectionDetail
                                titre="Recettes"
                                icone="trending-up"
                                couleur={COLORS.green}
                                fond={COLORS.greenSoft}
                              >
                                <BlocDetailVersement titre="Produits" lignes={d.produit} couleur={COLORS.green} signe="+ " />
                                <BlocDetailVersement titre="Appels de loyer" lignes={d.appel_loyer} couleur={COLORS.green} signe="+ " />
                              </SectionDetail>
                            )}

                            {aDesCharges && (
                              <SectionDetail
                                titre="Charges déduites"
                                icone="trending-down"
                                couleur={COLORS.red}
                                fond={COLORS.redSoft}
                              >
                                <BlocDetailVersement titre="Charges fixes" lignes={d.charge_fixe} couleur={COLORS.orange} signe="- " />
                                <BlocDetailVersement titre="Charges mandant" lignes={d.charge_mandant} couleur={COLORS.red} signe="- " />
                                <BlocDetailVersement titre="Charges exceptionnelles" lignes={d.charge_exceptionnelle} couleur={COLORS.red} signe="- " />
                                <BlocDetailVersement titre="Régularisations de charges" lignes={d.regule_charge} couleur={COLORS.purple} signe="- " />
                              </SectionDetail>
                            )}
                          </>
                        ) : (
                          <Text style={styles.detailVide}>Aucun détail pour ce versement.</Text>
                        )}
                      </View>
                    )}

                    <TouchableOpacity
                      style={styles.toggleDetail}
                      activeOpacity={0.7}
                      onPress={() => setVersementOuvert(ouvert ? null : v.numero)}
                    >
                      <Text style={styles.toggleDetailText}>
                        {ouvert ? "Masquer le détail" : "Voir le détail"}
                      </Text>
                      <Ionicons name={ouvert ? "chevron-up" : "chevron-down"} size={14} color={COLORS.blue} />
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          ))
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
    borderRadius: 16,
    padding: 16,
    marginTop: 6,
    elevation: 4,
    shadowColor: "#0A2A5E",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12
  },
  coin: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.gold,
    alignItems: "center",
    justifyContent: "center"
  },
  cardLabel: {
    color: "#CBD5E1",
    fontSize: 12
  },
  cardAmount: {
    color: COLORS.white,
    fontSize: 24,
    fontWeight: "900",
    marginTop: 2
  },
  cardDevise: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.gold
  },
  cardStats: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.12)"
  },
  cardStat: {
    flex: 1,
    alignItems: "center"
  },
  cardStatSep: {
    width: 1,
    height: 28,
    backgroundColor: "rgba(255,255,255,0.15)"
  },
  cardStatValeur: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: "800"
  },
  cardStatLabel: {
    color: "#CBD5E1",
    fontSize: 10,
    marginTop: 2
  },

  /* Séparateur d'année */
  anneeEntete: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 18,
    marginBottom: 8
  },
  anneeTitre: {
    fontSize: 15,
    fontWeight: "900",
    color: COLORS.navy
  },
  anneeLigne: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.border
  },
  anneeNb: {
    fontSize: 11,
    fontWeight: "800",
    color: COLORS.grey,
    backgroundColor: COLORS.white,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    overflow: "hidden"
  },

  /* Carte versement */
  versementCard: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    paddingTop: 12,
    paddingHorizontal: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3
  },
  versementTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12
  },
  pastille: {
    width: 52,
    height: 56,
    borderRadius: 12,
    backgroundColor: COLORS.blueSoft,
    alignItems: "center",
    justifyContent: "center"
  },
  pastilleMois: {
    color: COLORS.blue,
    fontSize: 13,
    fontWeight: "900"
  },
  pastilleAnnee: {
    color: COLORS.navy,
    fontSize: 11,
    fontWeight: "700",
    marginTop: 1
  },
  versementPeriode: {
    color: COLORS.grey,
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.3
  },
  versementAmount: {
    color: COLORS.navy,
    fontSize: 18,
    fontWeight: "900",
    marginTop: 2
  },
  versementDevise: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.grey
  },
  versementDateLigne: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 3
  },
  versementDate: {
    color: COLORS.grey,
    fontSize: 11
  },
  succesBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 3,
    backgroundColor: COLORS.greenSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10
  },
  succesText: {
    color: COLORS.green,
    fontSize: 10,
    fontWeight: "800"
  },

  /* Boutons d'action */
  actions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12
  },
  btnAction: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: 10
  },
  btnActionText: {
    fontSize: 12,
    fontWeight: "800"
  },
  btnDisabled: {
    opacity: 0.55
  },

  /* Lien « Voir le détail » */
  toggleDetail: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    marginTop: 10,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border
  },
  toggleDetailText: {
    color: COLORS.blue,
    fontSize: 12,
    fontWeight: "800"
  },

  /* ─── Détail ─── */
  versementDetail: {
    marginTop: 12,
    gap: 10
  },
  section: {
    backgroundColor: "#FAFBFC",
    borderRadius: 10,
    borderLeftWidth: 3,
    padding: 10,
    gap: 8
  },
  sectionEntete: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },
  sectionIcone: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center"
  },
  sectionTitre: {
    fontSize: 13,
    fontWeight: "900"
  },
  blocDetail: {
    backgroundColor: COLORS.white,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingTop: 8
  },
  blocEntete: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border
  },
  blocBarre: {
    width: 3,
    height: 14,
    borderRadius: 2
  },
  blocTitre: {
    flex: 1,
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.text
  },
  blocSousTotal: {
    fontSize: 12,
    fontWeight: "900"
  },
  detailLigne: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F3F6"
  },
  detailLigneDerniere: {
    borderBottomWidth: 0
  },
  detailLabel: {
    flex: 1,
    fontSize: 12,
    color: COLORS.text
  },
  detailValeur: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.text
  },
  detailVide: {
    color: COLORS.grey,
    fontSize: 12,
    textAlign: "center",
    paddingVertical: 6
  },

  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 24,
    marginTop: 18,
    alignItems: "center",
    gap: 8
  },
  emptyText: {
    color: COLORS.grey,
    fontSize: 12
  },
  bottomSpace: {
    height: 24
  }
});