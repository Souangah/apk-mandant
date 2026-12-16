import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Image,
  ActivityIndicator,
  RefreshControl
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";

import Header from "../../config/header";
import { useGlobalUser } from "../../config/global-user";

const COLORS = {
  navy: "#0A2A5E",
  blue: "#0B5ED7",
  gold: "#D9A441",
  grey: "#8A94A6",
  light: "#F2F4F7",
  white: "#FFFFFF",
  green: "#2E7D32",
  orange: "#E8870E",
  border: "#E6EAF0",
  ligne: "#EEF1F5"
};

const API_CONTENTIEUX = "https://sidney-espace.sidneyespace.com/api/locataires-contentieux.php";

// ─── Les 3 états de service_contencieux (valeur en base -> affichage) ───
const ETATS = {
  "En attente": { libelle: "En attente", icone: "hourglass-outline", couleur: COLORS.orange, fond: "#FFF3E0" },
  Encour: { libelle: "En cours", icone: "sync-outline", couleur: COLORS.blue, fond: "#EAF2FF" },
  Cloturer: { libelle: "Clôturé", icone: "checkmark-circle-outline", couleur: COLORS.green, fond: "#E8F5E9" }
};

const FILTRES = [
  { cle: "Tous", libelle: "Tous", icone: "layers-outline", couleur: COLORS.navy, fond: "#EEF1F6" },
  { cle: "En attente", ...ETATS["En attente"] },
  { cle: "Encour", ...ETATS.Encour },
  { cle: "Cloturer", ...ETATS.Cloturer }
];

/* ════════════════════════════════════════════════════════════
   1. FONCTION PRINCIPALE (en première position)
   ════════════════════════════════════════════════════════════ */

export default function LocatairesContentieux() {
  const navigation = useNavigation();
  const route = useRoute();
  const { user } = useGlobalUser();

  const mandatNumero = route.params?.mandatNumero || "";
  const mandatTitre = route.params?.mandatTitre || "";

  const [contentieux, setContentieux] = useState([]);
  const [recherche, setRecherche] = useState("");
  const [filtreEtat, setFiltreEtat] = useState("Tous");
  const [chargement, setChargement] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const charger = useCallback(async () => {
    if (!user?.matricule && !user?.nom_prenom) {
      setChargement(false);
      setRefreshing(false);
      return;
    }
    try {
      const base = `matricule=${encodeURIComponent(user.matricule || "")}&nom_prenom=${encodeURIComponent(user.nom_prenom || "")}`;
      const mandat = mandatNumero ? `&mandat=${encodeURIComponent(mandatNumero)}` : "";
      const res = await fetch(`${API_CONTENTIEUX}?${base}${mandat}`);
      const data = await res.json();
      if (data.success) {
        setContentieux(data.contentieux || []);
      } else {
        console.log("Erreur contentieux :", data.message, data.error);
      }
    } catch (e) {
      console.log("Erreur contentieux :", e);
    } finally {
      setChargement(false);
      setRefreshing(false);
    }
  }, [user?.matricule, user?.nom_prenom, mandatNumero]);

  useEffect(() => {
    charger();
  }, [charger]);

  // ─── Compteurs par état ───
  const compteurs = useMemo(() => {
    const compte = { Tous: contentieux.length, "En attente": 0, Encour: 0, Cloturer: 0 };
    contentieux.forEach((c) => {
      compte[normaliserEtat(c.etat)] += 1;
    });
    return compte;
  }, [contentieux]);

  // ─── Filtre + recherche ───
  const liste = useMemo(() => {
    const texte = recherche.trim().toLowerCase();
    return contentieux.filter((c) => {
      if (filtreEtat !== "Tous" && normaliserEtat(c.etat) !== filtreEtat) return false;
      if (texte === "") return true;
      return [c.locataire_nom, c.titre, c.local_intitule, c.mandat_intitule]
        .some((v) => String(v || "").toLowerCase().includes(texte));
    });
  }, [contentieux, recherche, filtreEtat]);

  const libelleFiltre = FILTRES.find((f) => f.cle === filtreEtat)?.libelle || filtreEtat;

  const enTete = (
    <View>
      {/* Tuiles de synthèse = filtres */}
      <View style={styles.tuilesRow}>
        {FILTRES.map((f) => {
          const actif = filtreEtat === f.cle;
          return (
            <TouchableOpacity
              key={f.cle}
              style={[
                styles.tuile,
                { borderColor: actif ? f.couleur : COLORS.border },
                actif && { backgroundColor: f.fond }
              ]}
              activeOpacity={0.8}
              onPress={() => setFiltreEtat(f.cle)}
            >
              <View style={[styles.tuileIcone, { backgroundColor: actif ? COLORS.white : f.fond }]}>
                <Ionicons name={f.icone} size={14} color={f.couleur} />
              </View>
              <Text style={[styles.tuileValeur, { color: actif ? f.couleur : COLORS.navy }]}>
                {compteurs[f.cle] || 0}
              </Text>
              <Text style={styles.tuileLabel} numberOfLines={1}>
                {f.libelle}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={styles.total}>
        {liste.length} contentieux {recherche || filtreEtat !== "Tous" ? "trouvé(s)" : "enregistré(s)"}
      </Text>
    </View>
  );

  return (
    <View style={styles.screen}>
      <Header
        title={mandatTitre ? `Contentieux — ${mandatTitre}` : "Locataires sous contentieux"}
        showBack={true}
        onBack={() => navigation.goBack()}
      />

      <View style={styles.sheet}>
        {/* Recherche fixe en haut */}
        <View style={styles.rechercheBox}>
          <Ionicons name="search" size={15} color={COLORS.grey} />
          <TextInput
            style={styles.rechercheInput}
            placeholder="Rechercher locataire, titre, local..."
            placeholderTextColor={COLORS.grey}
            value={recherche}
            onChangeText={setRecherche}
            returnKeyType="search"
          />
          {!!recherche && (
            <TouchableOpacity onPress={() => setRecherche("")}>
              <Ionicons name="close-circle" size={16} color={COLORS.grey} />
            </TouchableOpacity>
          )}
        </View>

        <FlatList
          data={chargement ? [] : liste}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => <CarteContentieux item={item} />}
          ListHeaderComponent={chargement ? null : enTete}
          ListEmptyComponent={
            chargement ? (
              <ActivityIndicator color={COLORS.navy} style={{ marginTop: 30 }} />
            ) : (
              <View style={styles.emptyCard}>
                <View style={styles.emptyIcone}>
                  <Ionicons name="shield-checkmark-outline" size={26} color={COLORS.navy} />
                </View>
                <Text style={styles.emptyTitle}>Aucun locataire sous contentieux</Text>
                <Text style={styles.emptyText}>
                  {recherche
                    ? "Aucun contentieux ne correspond à votre recherche."
                    : filtreEtat !== "Tous"
                      ? `Aucun contentieux « ${libelleFiltre} ».`
                      : mandatTitre
                        ? "Aucun contentieux pour ce mandat."
                        : "Bonne nouvelle : aucun de vos locataires n'est sous contentieux."}
                </Text>
              </View>
            )
          }
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                charger();
              }}
            />
          }
        />
      </View>
    </View>
  );
}

/* ════════════════════════════════════════════════════════════
   2. FONCTIONS UTILES
   ════════════════════════════════════════════════════════════ */

// Normalise l'état de la base vers les 3 seuls états autorisés
const normaliserEtat = (etatBrut) => {
  const e = String(etatBrut || "").trim().toLowerCase();
  if (["cloturer", "clôturer", "cloture", "clôture", "clôturé", "cloturé"].includes(e)) return "Cloturer";
  if (["encour", "en cours", "en-cours", "encours"].includes(e)) return "Encour";
  return "En attente";
};

const styleEtat = (etatBrut) => ETATS[normaliserEtat(etatBrut)];

const dateValide = (date) => {
  const d = String(date || "").trim();
  if (!d || d.startsWith("0000-00-00")) return null;
  const dt = new Date(d.replace(" ", "T"));
  return isNaN(dt.getTime()) ? null : dt;
};

const formaterDate = (date) => {
  const dt = dateValide(date);
  if (!dt) return "";
  return dt.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
};

const formaterDateHeure = (date) => {
  const dt = dateValide(date);
  if (!dt) return "";
  const heure = `${String(dt.getHours()).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")}`;
  return `${formaterDate(date)} à ${heure}`;
};

// "50", "50%", "50,5 %" -> 50.5 (borné entre 0 et 100)
const tauxEnNombre = (taux) => {
  const n = Number(String(taux || "").replace("%", "").replace(",", ".").trim());
  return isNaN(n) ? 0 : Math.min(100, Math.max(0, n));
};

const tauxAffiche = (taux) => {
  const t = String(taux ?? "").trim();
  if (t === "") return "—";
  return t.includes("%") ? t.replace(/\s+/g, "") : `${t}%`;
};

const initiales = (nom) => {
  const mots = String(nom || "").trim().split(/\s+/).filter(Boolean);
  if (mots.length === 0) return "?";
  if (mots.length === 1) return mots[0].slice(0, 2).toUpperCase();
  return (mots[0][0] + mots[1][0]).toUpperCase();
};

/* ════════════════════════════════════════════════════════════
   3. PETITS ÉLÉMENTS
   ════════════════════════════════════════════════════════════ */

function BadgeEtat({ etat, petit = false }) {
  const s = styleEtat(etat);
  return (
    <View style={[styles.badgeEtat, petit && styles.badgeEtatPetit, { backgroundColor: s.fond }]}>
      <View style={[styles.badgePoint, { backgroundColor: s.couleur }]} />
      <Text style={[styles.badgeEtatText, petit && { fontSize: 9 }, { color: s.couleur }]} numberOfLines={1}>
        {s.libelle}
      </Text>
    </View>
  );
}

function LigneInfo({ icone, texte, couleur = COLORS.grey }) {
  if (!texte) return null;
  return (
    <View style={styles.ligneInfo}>
      <Ionicons name={icone} size={12} color={couleur} />
      <Text style={[styles.ligneInfoTexte, { color: couleur }]} numberOfLines={1}>
        {texte}
      </Text>
    </View>
  );
}

function Auteur({ nom }) {
  if (!nom) return null;
  return (
    <View style={styles.auteur}>
      <View style={styles.auteurAvatar}>
        <Text style={styles.auteurInitiales}>{initiales(nom)}</Text>
      </View>
      <Text style={styles.auteurNom} numberOfLines={1}>
        {nom}
      </Text>
    </View>
  );
}

/* ════════════════════════════════════════════════════════════
   4. CARTE D'UN CONTENTIEUX + ÉVOLUTION
   ════════════════════════════════════════════════════════════ */

function CarteContentieux({ item }) {
  const [evolutionOuverte, setEvolutionOuverte] = useState(false);
  const [descriptionOuverte, setDescriptionOuverte] = useState(false);

  const s = styleEtat(item.etat);
  const estCloture = normaliserEtat(item.etat) === "Cloturer";
  const taux = tauxEnNombre(item.taux_avancement);
  const evolution = Array.isArray(item.evolution) ? item.evolution : [];
  // Étape la plus récente en haut
  const etapes = [...evolution].reverse();
  const description = String(item.description || "").trim();
  const conclusion = String(item.commentaire_cloture || "").trim();

  return (
    <View style={[styles.card, { borderLeftColor: s.couleur }]}>
      {/* ─── En-tête : locataire + état ─── */}
      <View style={styles.cardTop}>
        {item.locataire_photo ? (
          <Image source={{ uri: item.locataire_photo }} style={styles.photo} />
        ) : (
          <View style={styles.photoInitiales}>
            <Text style={styles.photoInitialesText}>{initiales(item.locataire_nom)}</Text>
          </View>
        )}

        <View style={styles.flex1}>
          <Text style={styles.nom} numberOfLines={1}>
            {item.locataire_nom || "Locataire inconnu"}
          </Text>
          {!!item.locataire_profession && (
            <Text style={styles.profession} numberOfLines={1}>
              {item.locataire_profession}
            </Text>
          )}
        </View>

        <BadgeEtat etat={item.etat} />
      </View>

      {/* ─── Local + mandat ─── */}
      <View style={styles.infosRow}>
        <LigneInfo icone="business-outline" texte={item.local_intitule} couleur={COLORS.blue} />
        <LigneInfo icone="document-text-outline" texte={item.mandat_intitule} />
      </View>

      {/* ─── Objet du contentieux ─── */}
      <View style={styles.objetBox}>
        <View style={styles.objetEntete}>
          <Ionicons name="alert-circle" size={14} color={COLORS.navy} />
          <Text style={styles.titre} numberOfLines={2}>
            {item.titre || "Contentieux"}
          </Text>
        </View>
        {!!description && (
          <>
            <Text style={styles.description} numberOfLines={descriptionOuverte ? undefined : 3}>
              {description}
            </Text>
            {description.length > 140 && (
              <TouchableOpacity onPress={() => setDescriptionOuverte(!descriptionOuverte)} hitSlop={8}>
                <Text style={styles.voirPlus}>{descriptionOuverte ? "Voir moins" : "Voir plus"}</Text>
              </TouchableOpacity>
            )}
          </>
        )}
        {!!item.date_heure && (
          <View style={styles.ouvertureRow}>
            <Text style={styles.date}>Ouvert le {formaterDateHeure(item.date_heure)}</Text>
            <Auteur nom={item.saisir_par} />
          </View>
        )}
      </View>

      {/* ─── Avancement ─── */}
      <View style={styles.avancementBox}>
        <View style={styles.avancementLigne}>
          <Text style={styles.avancementLabel}>Avancement</Text>
          <Text style={[styles.avancementValeur, { color: s.couleur }]}>
            {tauxAffiche(item.taux_avancement)}
          </Text>
        </View>
        <View style={styles.barreFond}>
          <View style={[styles.barreRemplie, { width: `${taux}%`, backgroundColor: s.couleur }]} />
        </View>
        <Text style={styles.avancementSous}>
          {item.nombre_etapes || 0} étape(s)
          {item.derniere_etape_date ? ` • mise à jour le ${formaterDate(item.derniere_etape_date)}` : ""}
        </Text>
      </View>

      {/* ─── Conclusion si clôturé ─── */}
      {estCloture && !!conclusion && (
        <View style={styles.conclusionBox}>
          <Text style={styles.conclusionTitre}>
            Conclusion{item.date_cloture ? ` • ${formaterDate(item.date_cloture)}` : ""}
          </Text>
          <Text style={styles.conclusionTexte}>{conclusion}</Text>
        </View>
      )}

      {/* ─── Bouton évolution ─── */}
      <TouchableOpacity
        style={[styles.boutonEvolution, evolutionOuverte && styles.boutonEvolutionActif]}
        activeOpacity={0.8}
        onPress={() => setEvolutionOuverte(!evolutionOuverte)}
      >
        <Ionicons name="git-branch-outline" size={13} color={evolutionOuverte ? COLORS.white : COLORS.navy} />
        <Text style={[styles.boutonEvolutionText, evolutionOuverte && { color: COLORS.white }]}>
          {evolutionOuverte ? "Masquer l'évolution" : `Voir l'évolution (${evolution.length})`}
        </Text>
        <Ionicons
          name={evolutionOuverte ? "chevron-up" : "chevron-down"}
          size={13}
          color={evolutionOuverte ? COLORS.white : COLORS.navy}
        />
      </TouchableOpacity>

      {/* ─── Timeline de l'évolution (la plus récente en haut) ─── */}
      {evolutionOuverte && (
        <View style={styles.timeline}>
          {etapes.length === 0 ? (
            <Text style={styles.timelineVide}>Aucune évolution enregistrée pour le moment.</Text>
          ) : (
            etapes.map((etape, index) => {
              const se = styleEtat(etape.etat);
              const derniere = index === 0;
              return (
                <View key={`${item.id}-etape-${index}`} style={styles.etape}>
                  {/* Colonne gauche : point + trait */}
                  <View style={styles.etapeRail}>
                    <View
                      style={[
                        styles.etapePoint,
                        { borderColor: se.couleur },
                        derniere && { backgroundColor: se.couleur }
                      ]}
                    />
                    {index < etapes.length - 1 && <View style={styles.etapeLigne} />}
                  </View>

                  {/* Contenu de l'étape */}
                  <View style={[styles.etapeCarte, derniere && styles.etapeCarteDerniere]}>
                    <View style={styles.etapeEntete}>
                      <View style={[styles.etapeTauxPill, { backgroundColor: se.fond }]}>
                        <Text style={[styles.etapeTaux, { color: se.couleur }]}>
                          {tauxAffiche(etape.taux_avancement)}
                        </Text>
                      </View>
                      <BadgeEtat etat={etape.etat} petit />
                      {derniere && <Text style={styles.etapeRecente}>Dernière</Text>}
                    </View>

                    {!!etape.rapport && <Text style={styles.etapeRapport}>{etape.rapport}</Text>}

                    <View style={styles.etapePied}>
                      <Text style={styles.etapeDate}>{formaterDateHeure(etape.date_heure)}</Text>
                      <Auteur nom={etape.saisir_par} />
                    </View>
                  </View>
                </View>
              );
            })
          )}
        </View>
      )}
    </View>
  );
}

/* ════════════════════════════════════════════════════════════
   5. STYLES (en dernier)
   ════════════════════════════════════════════════════════════ */

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.navy },
  sheet: {
    flex: 1,
    backgroundColor: COLORS.light,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    marginTop: -12,
    paddingHorizontal: 12,
    paddingTop: 12
  },
  content: { paddingBottom: 24 },
  flex1: { flex: 1 },

  // ─── Recherche ───
  rechercheBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10
  },
  rechercheInput: { flex: 1, fontSize: 12, color: COLORS.navy, padding: 0 },

  // ─── Tuiles filtres ───
  tuilesRow: { flexDirection: "row", gap: 6 },
  tuile: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    borderWidth: 1.5,
    paddingVertical: 8,
    alignItems: "center"
  },
  tuileIcone: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center"
  },
  tuileValeur: { fontSize: 15, fontWeight: "900", marginTop: 3 },
  tuileLabel: { color: COLORS.grey, fontSize: 9, fontWeight: "700" },

  total: { color: COLORS.grey, fontSize: 11, fontWeight: "700", marginTop: 10, marginBottom: 8 },

  // ─── Carte ───
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderLeftWidth: 4,
    shadowColor: COLORS.navy,
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2
  },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  photo: { width: 46, height: 46, borderRadius: 23, backgroundColor: COLORS.light },
  photoInitiales: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.navy,
    alignItems: "center",
    justifyContent: "center"
  },
  photoInitialesText: { color: COLORS.white, fontSize: 15, fontWeight: "900" },
  nom: { fontSize: 14, fontWeight: "900", color: COLORS.navy },
  profession: { color: COLORS.grey, fontSize: 11, marginTop: 1 },

  badgeEtat: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    maxWidth: 100
  },
  badgeEtatPetit: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8 },
  badgePoint: { width: 6, height: 6, borderRadius: 3 },
  badgeEtatText: { fontSize: 10, fontWeight: "800" },

  infosRow: { marginTop: 10, gap: 3 },
  ligneInfo: { flexDirection: "row", alignItems: "center", gap: 5 },
  ligneInfoTexte: { flex: 1, fontSize: 11, fontWeight: "700" },

  // ─── Objet ───
  objetBox: {
    marginTop: 10,
    backgroundColor: "#F8F9FB",
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.ligne
  },
  objetEntete: { flexDirection: "row", alignItems: "flex-start", gap: 6 },
  titre: { flex: 1, fontSize: 12.5, fontWeight: "800", color: COLORS.navy },
  description: { color: COLORS.grey, fontSize: 11, lineHeight: 16, marginTop: 5 },
  voirPlus: { color: COLORS.blue, fontSize: 10.5, fontWeight: "800", marginTop: 3 },
  ouvertureRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.ligne
  },
  date: { color: COLORS.grey, fontSize: 10, flexShrink: 1 },

  auteur: { flexDirection: "row", alignItems: "center", gap: 5, maxWidth: "55%" },
  auteurAvatar: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.gold,
    alignItems: "center",
    justifyContent: "center"
  },
  auteurInitiales: { color: COLORS.white, fontSize: 8, fontWeight: "900" },
  auteurNom: { color: COLORS.navy, fontSize: 10, fontWeight: "700", flexShrink: 1 },

  // ─── Avancement ───
  avancementBox: { marginTop: 10 },
  avancementLigne: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  avancementLabel: { color: COLORS.navy, fontSize: 11, fontWeight: "800" },
  avancementValeur: { fontSize: 13, fontWeight: "900" },
  barreFond: { height: 7, borderRadius: 4, backgroundColor: COLORS.border, marginTop: 6, overflow: "hidden" },
  barreRemplie: { height: 7, borderRadius: 4 },
  avancementSous: { color: COLORS.grey, fontSize: 10, marginTop: 5 },

  // ─── Conclusion ───
  conclusionBox: {
    marginTop: 10,
    backgroundColor: "#F1F8F2",
    borderRadius: 10,
    padding: 9
  },
  conclusionTitre: { color: COLORS.green, fontSize: 10.5, fontWeight: "800", marginBottom: 2 },
  conclusionTexte: { color: COLORS.grey, fontSize: 11, lineHeight: 15 },

  // ─── Bouton évolution ───
  boutonEvolution: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    borderWidth: 1,
    borderColor: COLORS.navy,
    borderRadius: 10,
    paddingVertical: 8,
    marginTop: 12
  },
  boutonEvolutionActif: { backgroundColor: COLORS.navy },
  boutonEvolutionText: { color: COLORS.navy, fontSize: 11, fontWeight: "800" },

  // ─── Timeline ───
  timeline: { marginTop: 12 },
  timelineVide: { color: COLORS.grey, fontSize: 11, textAlign: "center", paddingVertical: 8 },
  etape: { flexDirection: "row", gap: 8 },
  etapeRail: { width: 14, alignItems: "center" },
  etapePoint: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    backgroundColor: COLORS.white,
    marginTop: 10
  },
  etapeLigne: { flex: 1, width: 2, backgroundColor: COLORS.border, marginTop: 2 },
  etapeCarte: {
    flex: 1,
    backgroundColor: "#F8F9FB",
    borderRadius: 10,
    padding: 9,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.ligne
  },
  etapeCarteDerniere: { backgroundColor: COLORS.white, borderColor: COLORS.border },
  etapeEntete: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" },
  etapeTauxPill: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8 },
  etapeTaux: { fontSize: 10.5, fontWeight: "900" },
  etapeRecente: { color: COLORS.gold, fontSize: 9.5, fontWeight: "800", marginLeft: "auto" },
  etapeRapport: { color: COLORS.navy, fontSize: 11, lineHeight: 16, marginTop: 6 },
  etapePied: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginTop: 7
  },
  etapeDate: { color: COLORS.grey, fontSize: 9.5, flexShrink: 1 },

  // ─── Vide ───
  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    marginTop: 8
  },
  emptyIcone: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: "#EAF2FF",
    alignItems: "center",
    justifyContent: "center"
  },
  emptyTitle: { color: COLORS.navy, fontSize: 13, fontWeight: "800", marginTop: 10 },
  emptyText: { color: COLORS.grey, fontSize: 11, marginTop: 3, textAlign: "center" }
});