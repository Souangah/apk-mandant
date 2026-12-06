import React, { useState, useEffect, useCallback } from "react";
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
  text: "#1F2A44",
  light: "#F2F4F7",
  white: "#FFFFFF",
  border: "#E6EAF0",
  green: "#1E8E3E",
  greenSoft: "#E6F4EA",
  red: "#D93025",
  redSoft: "#FDECEA",
  orange: "#E65100",
  orangeSoft: "#FFF3E0",
  purple: "#6A3FD6",
  blueSoft: "#EAF2FF"
};

const PASTILLES = [
  { color: "#0B5ED7", bg: "#EAF2FF" },
  { color: "#6A3FD6", bg: "#F0EBFD" },
  { color: "#E65100", bg: "#FFF3E0" },
  { color: "#1E8E3E", bg: "#E6F4EA" }
];

const MOIS_COURTS = ["jan", "fév", "mars", "avr", "mai", "juin", "juil", "août", "sept", "oct", "nov", "déc"];
const API_REVENUS = "https://sidney-espace.sidneyespace.com/api/revenus.php";
const ONGLETS = [
  { label: "Ce mois", valeur: "mois" },
  { label: "Trimestre", valeur: "trimestre" },
  { label: "Année", valeur: "annee" }
];

const formaterMontant = (v) =>
  String(Math.round(Number(v) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

const taux = (paye, attendu) => {
  const a = Number(attendu) || 0;
  if (a <= 0) return 0;
  return Math.max(0, Math.min(100, ((Number(paye) || 0) / a) * 100));
};

const couleurTaux = (pct, attendu) => {
  if (!(Number(attendu) > 0)) return { color: COLORS.grey, bg: COLORS.light };
  if (pct >= 80) return { color: COLORS.green, bg: COLORS.greenSoft };
  if (pct >= 50) return { color: COLORS.orange, bg: COLORS.orangeSoft };
  return { color: COLORS.red, bg: COLORS.redSoft };
};

const decouperDate = (date) => {
  const [jour, mois] = String(date || "").split("/");
  return { jour: jour || "--", mois: MOIS_COURTS[Number(mois) - 1] || "" };
};

function BarreFiltres({ onglet, onOnglet, periodeLabel, onPeriode }) {
  return (
    <View>
      <View style={styles.segment}>
        {ONGLETS.map((o) => {
          const actif = onglet === o.valeur;
          return (
            <TouchableOpacity
              key={o.valeur}
              style={[styles.segmentBtn, actif && styles.segmentBtnActif]}
              activeOpacity={0.85}
              onPress={() => onOnglet(o.valeur)}
            >
              <Text style={[styles.segmentText, actif && styles.segmentTextActif]}>{o.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <View style={styles.periode}>
        <TouchableOpacity style={styles.periodeBtn} onPress={() => onPeriode(-1)} activeOpacity={0.8}>
          <Ionicons name="chevron-back" size={14} color={COLORS.navy} />
        </TouchableOpacity>
        <Text style={styles.periodeLabel}>{periodeLabel || "—"}</Text>
        <TouchableOpacity style={styles.periodeBtn} onPress={() => onPeriode(1)} activeOpacity={0.8}>
          <Ionicons name="chevron-forward" size={14} color={COLORS.navy} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

function CarteHero({ revenus }) {
  return (
    <View style={styles.hero}>
      <View style={styles.heroCercle1} />
      <View style={styles.heroCercle2} />
      <View style={styles.heroTop}>
        <Ionicons name="trending-up" size={14} color={COLORS.gold} />
        <Text style={styles.heroLabel}>Versement total</Text>
      </View>
      <Text style={styles.heroMontant}>
        {formaterMontant(revenus?.total_versement)}
        <Text style={styles.heroDevise}>  FCFA</Text>
      </Text>
      <View style={styles.heroBas}>
        <View style={styles.heroPuce}>
          <Ionicons name="receipt-outline" size={12} color={COLORS.gold} />
          <Text style={styles.heroPuceText}>
            Frais de versement · {formaterMontant(revenus?.total_frais)} F
          </Text>
        </View>
        <Text style={styles.heroNb}>
          {revenus?.nombre_mandats || 0} mandat{(revenus?.nombre_mandats || 0) > 1 ? "s" : ""}
        </Text>
      </View>
    </View>
  );
}

function CarteRecouvrement({ revenus }) {
  const pct = taux(revenus?.total_paye, revenus?.total_attendu);
  const badge = couleurTaux(pct, revenus?.total_attendu);
  const colonnes = [
    { label: "Attendu", valeur: revenus?.total_attendu, color: COLORS.text },
    { label: "Payé", valeur: revenus?.total_paye, color: COLORS.green },
    { label: "Impayé", valeur: revenus?.total_impaye, color: COLORS.red }
  ];
  return (
    <View style={styles.carte}>
      <View style={styles.recTop}>
        <Text style={styles.carteTitre}>Recouvrement des loyers</Text>
        <View style={[styles.badge, { backgroundColor: badge.bg }]}>
          <Text style={[styles.badgeText, { color: badge.color }]}>{pct.toFixed(1).replace(".0", "")} %</Text>
        </View>
      </View>
      <View style={styles.barre}>
        {pct > 0 && <View style={[styles.barrePaye, { width: `${pct}%` }]} />}
      </View>
      <View style={styles.recColonnes}>
        {colonnes.map((c, i) => (
          <View key={c.label} style={[styles.recCol, i > 0 && styles.recColBordure]}>
            <Text style={styles.recLabel}>{c.label}</Text>
            <Text style={[styles.recValeur, { color: c.color }]} numberOfLines={1} adjustsFontSizeToFit>
              {formaterMontant(c.valeur)}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function LigneDetail({ label, valeur, couleur }) {
  return (
    <View style={styles.detailLigne}>
      <View style={[styles.detailDot, { backgroundColor: couleur }]} />
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={[styles.detailValeur, { color: couleur }]}>{formaterMontant(valeur)} F</Text>
    </View>
  );
}

function LigneMandat({ mandat, index, ouvert, onToggle }) {
  const pastille = PASTILLES[index % PASTILLES.length];
  const pct = taux(mandat.paye, mandat.attendu);
  const badge = couleurTaux(pct, mandat.attendu);
  const lieu = [mandat.quartier, mandat.ville].filter(Boolean).join(", ");
  const initiale = String(mandat.intitule || "?").trim().charAt(0).toUpperCase();
  return (
    <View style={styles.mandat}>
      <TouchableOpacity style={styles.mandatTop} activeOpacity={0.8} onPress={onToggle}>
        <View style={[styles.avatar, { backgroundColor: pastille.bg }]}>
          <Text style={[styles.avatarText, { color: pastille.color }]}>{initiale}</Text>
        </View>
        <View style={styles.flex1}>
          <Text style={styles.mandatTitre} numberOfLines={1}>{mandat.intitule}</Text>
          <Text style={styles.mandatLieu} numberOfLines={1}>{lieu || "—"}</Text>
        </View>
        <View style={styles.mandatDroite}>
          <Text style={styles.mandatVersement}>{formaterMontant(mandat.versement)} F</Text>
          <View style={[styles.badgeMini, { backgroundColor: badge.bg }]}>
            <Text style={[styles.badgeMiniText, { color: badge.color }]}>
              {Number(mandat.attendu) > 0 ? `${Math.round(pct)} % payé` : "—"}
            </Text>
          </View>
        </View>
        <Ionicons name={ouvert ? "chevron-up" : "chevron-down"} size={14} color={COLORS.grey} />
      </TouchableOpacity>
      {ouvert && (
        <View style={styles.mandatDetail}>
          <View style={styles.barre}>
            {pct > 0 && <View style={[styles.barrePaye, { width: `${pct}%` }]} />}
          </View>
          <View style={styles.detailListe}>
            <LigneDetail label="Loyer attendu" valeur={mandat.attendu} couleur={COLORS.text} />
            <LigneDetail label="Loyer payé" valeur={mandat.paye} couleur={COLORS.green} />
            <LigneDetail label="Loyer impayé" valeur={mandat.impaye} couleur={COLORS.red} />
            <LigneDetail label="Versement" valeur={mandat.versement} couleur={COLORS.purple} />
            <LigneDetail label="Frais de versement" valeur={mandat.frais} couleur={COLORS.orange} />
          </View>
        </View>
      )}
    </View>
  );
}

/* ─── Un bloc du détail : libellé + montant - frais = total ───
   afficherFrais = true pour Produit et Appel loyer */
function BlocDetailVersement({ titre, lignes, couleur, signe = "", afficherFrais = false }) {
  if (!lignes || lignes.length === 0) return null;

  // total = somme (montant - frais) — jamais montant + frais
  // Version sans ?? imbriqué : aucune parenthèse à équilibrer
  const total = lignes.reduce((s, l) => {
    const montant = Number(l.montant) || 0;
    const frais = Number(l.frais) || 0;
    const totalLigne = l.total !== undefined && l.total !== null ? Number(l.total) : montant - frais;
    return s + (totalLigne || 0);
  }, 0);
  const totalMontant = lignes.reduce((s, l) => s + (Number(l.montant) || 0), 0);
  const totalFrais = lignes.reduce((s, l) => s + (Number(l.frais) || 0), 0);

  return (
    <View style={styles.blocDetail}>
      <Text style={[styles.blocDetailTitre, { color: couleur }]}>{titre}</Text>

      {lignes.map((l, i) => {
        const montantLigne = Number(l.montant) || 0;
        const fraisLigne = Number(l.frais) || 0;
        const totalLigne = l.total !== undefined && l.total !== null ? Number(l.total) : montantLigne - fraisLigne;
        return (
          <View key={`${l.libelle}-${i}`} style={styles.ligneProduit}>
            <View style={styles.detailLigne}>
              <View style={[styles.detailDot, { backgroundColor: couleur }]} />
              <Text style={styles.detailLabel} numberOfLines={1}>{l.libelle}</Text>
              <Text style={[styles.detailValeur, { color: couleur }]}>
                {signe}{formaterMontant(totalLigne)} F
              </Text>
            </View>
            {afficherFrais && (
              <View style={styles.sousLigne}>
                <Text style={styles.sousLigneText}>Montant : {formaterMontant(montantLigne)} F</Text>
                <Text style={styles.sousLigneText}>- Frais : {formaterMontant(fraisLigne)} F</Text>
              </View>
            )}
          </View>
        );
      })}

      <View style={styles.blocDetailTotal}>
        <Text style={styles.blocDetailTotalLabel}>Total {titre.toLowerCase()}</Text>
        <Text style={[styles.blocDetailTotalValeur, { color: couleur }]}>
          {signe}{formaterMontant(total)} F
        </Text>
      </View>
      {afficherFrais && totalFrais > 0 && (
        <Text style={styles.blocDetailSousTotal}>
          dont montant {formaterMontant(totalMontant)} F - frais {formaterMontant(totalFrais)} F
        </Text>
      )}
    </View>
  );
}

function LigneVersement({ versement, dernier, ouvert, onToggle }) {
  const { jour, mois } = decouperDate(versement.date);
  const d = versement.detail || {};
  const aUnDetail =
    (d.charge_fixe || []).length > 0 ||
    (d.charge_mandant || []).length > 0 ||
    (d.produit || []).length > 0 ||
    (d.charge_exceptionnelle || []).length > 0 ||
    (d.appel_loyer || []).length > 0 ||
    (d.regule_charge || []).length > 0;

  return (
    <View style={[styles.versementWrap, !dernier && styles.versementBordure]}>
      <TouchableOpacity style={styles.versement} activeOpacity={0.8} onPress={onToggle}>
        <View style={styles.dateBloc}>
          <Text style={styles.dateJour}>{jour}</Text>
          <Text style={styles.dateMois}>{mois}</Text>
        </View>
        <View style={styles.flex1}>
          <Text style={styles.versementMandat} numberOfLines={1}>
            {versement.intitule_mandat || "Mandat"}
          </Text>
          <Text style={styles.versementInfo} numberOfLines={1}>
            Virement effectué{versement.objet ? `  ·  ${versement.objet}` : ""}
          </Text>
        </View>
        <Text style={styles.versementMontant}>
          {formaterMontant(versement.montant_total || versement.montant)} F
        </Text>
        <Ionicons name={ouvert ? "chevron-up" : "chevron-down"} size={14} color={COLORS.grey} />
      </TouchableOpacity>

{ouvert && (
  <View style={styles.versementDetail}>
    {aUnDetail ? (
      <>
        <BlocDetailVersement titre="Charges fixes" lignes={d.charge_fixe} couleur={COLORS.orange} signe="- " />
        <BlocDetailVersement titre="Charges mandant" lignes={d.charge_mandant} couleur={COLORS.red} signe="- " />
        <BlocDetailVersement titre="Produits" lignes={d.produit} couleur={COLORS.green} signe="+ " afficherFrais={true} />
        <BlocDetailVersement titre="Charges exceptionnelles" lignes={d.charge_exceptionnelle} couleur={COLORS.red} signe="- " />
        <BlocDetailVersement titre="Appels de loyer" lignes={d.appel_loyer} couleur={COLORS.blue} signe="+ " afficherFrais={true} />
        <BlocDetailVersement titre="Régularisations de charges" lignes={d.regule_charge} couleur={COLORS.purple} signe="- " />

        {/* ← SEUL AJOUT */}
        <View style={styles.detailLigne}>
          <View style={[styles.detailDot, { backgroundColor: COLORS.orange }]} />
          <Text style={styles.detailLabel}>Frais de versement</Text>
          <Text style={[styles.detailValeur, { color: COLORS.orange }]}>
            {formaterMontant(versement.frais)} F
          </Text>
        </View>
      </>
    ) : (
      <Text style={styles.videTexte}>Aucun détail pour ce versement.</Text>
    )}
  </View>
)}
    </View>
  );
}

function TitreSection({ titre, compteur, action, onAction }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitre}>
        {titre}
        {compteur !== undefined && <Text style={styles.sectionCompteur}>  {compteur}</Text>}
      </Text>
      {!!action && (
        <TouchableOpacity onPress={onAction} activeOpacity={0.8}>
          <Text style={styles.sectionAction}>{action}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

function Vide({ icone, texte }) {
  return (
    <View style={styles.vide}>
      <Ionicons name={icone} size={24} color={COLORS.grey} />
      <Text style={styles.videTexte}>{texte}</Text>
    </View>
  );
}

export default function Revenus({ navigation }) {
  const { user } = useGlobalUser();
  const [onglet, setOnglet] = useState("mois");
  const [revenus, setRevenus] = useState(null);
  const [mandatOuvert, setMandatOuvert] = useState(null);
  const [versementOuvert, setVersementOuvert] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [periode, setPeriode] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });

  const chargerRevenus = useCallback(async () => {
    if (!user?.matricule && !user?.nom_prenom) {
      setChargement(false);
      setRefreshing(false);
      return;
    }
    try {
      const base = `matricule=${encodeURIComponent(user.matricule || "")}&nom_prenom=${encodeURIComponent(user.nom_prenom || "")}`;
      const res = await fetch(
        `${API_REVENUS}?${base}&periode=${encodeURIComponent(periode)}&onglet=${encodeURIComponent(onglet)}`
      );
      const data = await res.json();
      if (data.success) {
        setRevenus(data.revenus);
      } else {
        setRevenus(null);
        console.log("Erreur revenus :", data.message, data.error);
      }
    } catch (e) {
      setRevenus(null);
      console.log("Erreur revenus :", e);
    } finally {
      setChargement(false);
      setRefreshing(false);
    }
  }, [user?.matricule, user?.nom_prenom, periode, onglet]);

  useEffect(() => { chargerRevenus(); }, [chargerRevenus]);

  const changerOnglet = (valeur) => { setChargement(true); setOnglet(valeur); };
  const changerPeriode = (delta) => {
    const [a, m] = periode.split("-").map(Number);
    const d = new Date(a, m - 1 + delta, 1);
    setChargement(true);
    setPeriode(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  };

  const mandats = revenus?.mandats || [];
  const versements = revenus?.versements || [];

  return (
    <View style={styles.screen}>
      <Header title="Mes Revenus" showBack={true} onBack={() => navigation.goBack()} />
      <View style={styles.sheet}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); chargerRevenus(); }}
            />
          }
        >
          <BarreFiltres
            onglet={onglet}
            onOnglet={changerOnglet}
            periodeLabel={revenus?.periode_label}
            onPeriode={changerPeriode}
          />
          {chargement ? (
            <ActivityIndicator color={COLORS.navy} style={{ marginTop: 28 }} />
          ) : !revenus ? (
            <View style={styles.erreur}>
              <Ionicons name="cloud-offline-outline" size={28} color={COLORS.grey} />
              <Text style={styles.videTexte}>Impossible de charger les revenus.</Text>
              <TouchableOpacity style={styles.erreurBtn} onPress={chargerRevenus} activeOpacity={0.85}>
                <Text style={styles.erreurBtnText}>Réessayer</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <CarteHero revenus={revenus} />
              <CarteRecouvrement revenus={revenus} />
              <TitreSection titre="Mes mandats" compteur={mandats.length} />
              {mandats.length === 0 ? (
                <Vide icone="business-outline" texte="Aucun mandat trouvé." />
              ) : (
                mandats.map((m, i) => (
                  <LigneMandat
                    key={m.numero}
                    mandat={m}
                    index={i}
                    ouvert={mandatOuvert === m.numero}
                    onToggle={() => setMandatOuvert(mandatOuvert === m.numero ? null : m.numero)}
                  />
                ))
              )}
              <TitreSection
                titre="Derniers versements"
                action="Voir tout"
                onAction={() => navigation.navigate("Versement")}
              />
              {versements.length === 0 ? (
                <Vide icone="receipt-outline" texte="Aucun versement pour le moment." />
              ) : (
                <View style={styles.carte}>
                  {versements.map((v, i) => (
                    <LigneVersement
                      key={v.numero || String(i)}
                      versement={v}
                      dernier={i === versements.length - 1}
                      ouvert={versementOuvert === v.numero}
                      onToggle={() => setVersementOuvert(versementOuvert === v.numero ? null : v.numero)}
                    />
                  ))}
                </View>
              )}
            </>
          )}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.navy },
  sheet: {
    flex: 1,
    backgroundColor: COLORS.light,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -16
  },
  content: { padding: 14, paddingBottom: 28 },
  flex1: { flex: 1 },
  segment: {
    flexDirection: "row",
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 3,
    borderWidth: 1,
    borderColor: COLORS.border
  },
  segmentBtn: { flex: 1, alignItems: "center", paddingVertical: 7, borderRadius: 9 },
  segmentBtnActif: { backgroundColor: COLORS.navy },
  segmentText: { fontSize: 11, fontWeight: "700", color: COLORS.grey },
  segmentTextActif: { color: COLORS.white },
  periode: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
    paddingHorizontal: 2
  },
  periodeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center"
  },
  periodeLabel: { color: COLORS.navy, fontSize: 12, fontWeight: "800", textTransform: "capitalize" },
  hero: {
    backgroundColor: COLORS.navy,
    borderRadius: 18,
    padding: 16,
    marginTop: 12,
    overflow: "hidden",
    shadowColor: COLORS.navy,
    shadowOpacity: 0.22,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 5
  },
  heroCercle1: {
    position: "absolute",
    right: -30,
    top: -40,
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: "rgba(255,255,255,0.06)"
  },
  heroCercle2: {
    position: "absolute",
    right: 30,
    bottom: -50,
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "rgba(217,164,65,0.10)"
  },
  heroTop: { flexDirection: "row", alignItems: "center", gap: 6 },
  heroLabel: { color: "#B8C4DC", fontSize: 11, fontWeight: "700" },
  heroMontant: { color: COLORS.white, fontSize: 26, fontWeight: "900", marginTop: 6 },
  heroDevise: { fontSize: 12, fontWeight: "700", color: "#B8C4DC" },
  heroBas: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12
  },
  heroPuce: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(217,164,65,0.18)",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 9
  },
  heroPuceText: { color: COLORS.gold, fontSize: 10, fontWeight: "700" },
  heroNb: { color: "#B8C4DC", fontSize: 10, fontWeight: "600" },
  carte: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 4,
    marginTop: 10
  },
  carteTitre: { fontSize: 12, fontWeight: "800", color: COLORS.text },
  recTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 10,
    paddingBottom: 8
  },
  badge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 9 },
  badgeText: { fontSize: 11, fontWeight: "800" },
  barre: { height: 6, borderRadius: 3, backgroundColor: "#F8D7D7", overflow: "hidden" },
  barrePaye: { height: 6, backgroundColor: COLORS.green },
  recColonnes: { flexDirection: "row", paddingVertical: 12 },
  recCol: { flex: 1, alignItems: "center", paddingHorizontal: 4 },
  recColBordure: { borderLeftWidth: 1, borderLeftColor: COLORS.border },
  recLabel: { fontSize: 10, fontWeight: "600", color: COLORS.grey },
  recValeur: { fontSize: 13, fontWeight: "800", marginTop: 3 },
  section: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 18,
    marginBottom: 2
  },
  sectionTitre: { fontSize: 13, fontWeight: "800", color: COLORS.navy },
  sectionCompteur: { fontSize: 12, fontWeight: "700", color: COLORS.grey },
  sectionAction: { fontSize: 11, fontWeight: "700", color: COLORS.blue },
  mandat: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 8,
    overflow: "hidden"
  },
  mandatTop: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12 },
  avatar: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 14, fontWeight: "900" },
  mandatTitre: { fontSize: 12, fontWeight: "800", color: COLORS.text },
  mandatLieu: { fontSize: 10, color: COLORS.grey, marginTop: 2 },
  mandatDroite: { alignItems: "flex-end", gap: 3 },
  mandatVersement: { fontSize: 12, fontWeight: "800", color: COLORS.purple },
  badgeMini: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 7 },
  badgeMiniText: { fontSize: 9, fontWeight: "800" },
  mandatDetail: {
    paddingHorizontal: 12,
    paddingBottom: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 12
  },
  detailListe: { gap: 8, marginTop: 12 },
  detailLigne: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 2 },
  detailDot: { width: 7, height: 7, borderRadius: 4 },
  detailLabel: { flex: 1, fontSize: 11, fontWeight: "600", color: COLORS.grey },
  detailValeur: { fontSize: 12, fontWeight: "800" },
  versementWrap: { paddingVertical: 2 },
  versement: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10 },
  versementBordure: { borderBottomWidth: 1, borderBottomColor: COLORS.border },
  dateBloc: {
    width: 38,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: COLORS.blueSoft,
    alignItems: "center"
  },
  dateJour: { fontSize: 14, fontWeight: "900", color: COLORS.blue },
  dateMois: { fontSize: 9, fontWeight: "700", color: COLORS.blue, textTransform: "uppercase" },
  versementMandat: { fontSize: 12, fontWeight: "800", color: COLORS.text },
  versementInfo: { fontSize: 10, color: COLORS.grey, marginTop: 2 },
  versementMontant: { fontSize: 12, fontWeight: "800", color: COLORS.green },
  versementDetail: {
    paddingTop: 4,
    paddingBottom: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 10
  },
  blocDetail: { gap: 4, paddingTop: 6 },
  blocDetailTitre: { fontSize: 11, fontWeight: "800", marginBottom: 2 },
  blocDetailTotal: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 5,
    marginTop: 2
  },
  blocDetailTotalLabel: { fontSize: 11, fontWeight: "700", color: COLORS.text },
  blocDetailTotalValeur: { fontSize: 12, fontWeight: "800" },
  blocDetailSousTotal: { fontSize: 10, color: COLORS.grey, textAlign: "right" },
  ligneProduit: { gap: 1 },
  sousLigne: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingLeft: 15,
    paddingBottom: 3
  },
  sousLigneText: { fontSize: 10, color: COLORS.grey },
  vide: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
    alignItems: "center",
    gap: 6,
    marginTop: 8
  },
  videTexte: { color: COLORS.grey, fontSize: 11, textAlign: "center" },
  erreur: { alignItems: "center", gap: 8, marginTop: 36 },
  erreurBtn: { backgroundColor: COLORS.blue, paddingHorizontal: 20, paddingVertical: 8, borderRadius: 10 },
  erreurBtnText: { color: COLORS.white, fontWeight: "800", fontSize: 11 }
});