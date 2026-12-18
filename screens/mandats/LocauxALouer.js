import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  TouchableOpacity,
  TextInput,
  Image,
  ActivityIndicator,
  RefreshControl,
  Linking,
  Alert,
  Modal,
  Pressable,
  Share,
  useWindowDimensions
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";

import Header from "../../config/header";
import { useGlobalUser } from "../../config/global-user";

const COLORS = {
  navy: "#0A2A5E",
  blue: "#0B5ED7",
  gold: "#D9A441",
  grey: "#8A94A6",
  light: "#F2F4F7",
  white: "#FFFFFF",
  orange: "#E65100",
  green: "#2E7D32",
  whatsapp: "#25D366",
  danger: "#E53935",
  purple: "#7C4DFF",
  black: "#000000",
  border: "#E6EAF0"
};

const API_LOCAUX_MES = "https://sidney-espace.sidneyespace.com/api/locaux-a-louer.php";
const API_LOCAUX_AUTRES = "https://sidney-espace.sidneyespace.com/api/locaux-a-louer-autres.php";
const WHATSAPP_SERVICE = "0101513030";

/* ════════════════════════════════════════════════════════════
   1. FONCTION PRINCIPALE (en première position)
   ════════════════════════════════════════════════════════════ */

export default function LocauxALouer() {
  const navigation = useNavigation();
  const { user } = useGlobalUser();

  const [onglet, setOnglet] = useState("miens"); // "miens" | "autres"
  const [mesLocaux, setMesLocaux] = useState([]);
  const [autresLocaux, setAutresLocaux] = useState([]);
  const [recherche, setRecherche] = useState("");
  const [chargement, setChargement] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const chargerLocaux = useCallback(async () => {
    if (!user?.matricule && !user?.nom_prenom) {
      setChargement(false);
      setRefreshing(false);
      return;
    }

    try {
      const base = `matricule=${encodeURIComponent(user.matricule || "")}&nom_prenom=${encodeURIComponent(user.nom_prenom || "")}`;

      const [resMiens, resAutres] = await Promise.all([
        fetch(`${API_LOCAUX_MES}?${base}`),
        fetch(`${API_LOCAUX_AUTRES}?${base}`)
      ]);
      const [dataMiens, dataAutres] = await Promise.all([resMiens.json(), resAutres.json()]);

      if (dataMiens.success) {
        setMesLocaux(dataMiens.locaux || []);
      } else {
        console.log("Erreur mes locaux à louer :", dataMiens.message, dataMiens.error);
      }

      if (dataAutres.success) {
        setAutresLocaux(dataAutres.locaux || []);
      } else {
        console.log("Erreur autres locaux à louer :", dataAutres.message, dataAutres.error);
      }
    } catch (e) {
      console.log("Erreur locaux à louer :", e);
    } finally {
      setChargement(false);
      setRefreshing(false);
    }
  }, [user?.matricule, user?.nom_prenom]);

  useEffect(() => {
    chargerLocaux();
  }, [chargerLocaux]);

  const locauxOnglet = onglet === "miens" ? mesLocaux : autresLocaux;

  const liste = useMemo(() => {
    const texte = recherche.trim().toLowerCase();
    if (texte === "") return locauxOnglet;
    return locauxOnglet.filter((l) =>
      String(l.intitule || "").toLowerCase().includes(texte)
      || (onglet === "miens" && String(l.mandat_intitule || "").toLowerCase().includes(texte))
      || String(l.mandat_quartier || "").toLowerCase().includes(texte)
      || String(l.mandat_ville || "").toLowerCase().includes(texte)
    );
  }, [locauxOnglet, recherche, onglet]);

  const changerOnglet = (nouvelOnglet) => {
    if (nouvelOnglet === onglet) return;
    setOnglet(nouvelOnglet);
    setRecherche("");
  };

  const enTete = (
    <View>
      <Text style={styles.total}>
        {liste.length} local(aux) {recherche ? "trouvé(s)" : "vacant(s)"}
      </Text>
    </View>
  );

  return (
    <View style={styles.screen}>
      <Header title="Locaux à louer" showBack={true} onBack={() => navigation.goBack()} />

      <View style={styles.sheet}>
        <View style={styles.onglets}>
          <TouchableOpacity
            style={[styles.onglet, onglet === "miens" && styles.ongletActif]}
            onPress={() => changerOnglet("miens")}
            activeOpacity={0.8}
          >
            <Text style={[styles.ongletTexte, onglet === "miens" && styles.ongletTexteActif]}>
              Mes locaux
            </Text>
            <View style={[styles.ongletBadge, onglet === "miens" && styles.ongletBadgeActif]}>
              <Text style={[styles.ongletBadgeTexte, onglet === "miens" && styles.ongletBadgeTexteActif]}>
                {mesLocaux.length}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.onglet, onglet === "autres" && styles.ongletActif]}
            onPress={() => changerOnglet("autres")}
            activeOpacity={0.8}
          >
            <Text style={[styles.ongletTexte, onglet === "autres" && styles.ongletTexteActif]}>
              Autres locaux
            </Text>
            <View style={[styles.ongletBadge, onglet === "autres" && styles.ongletBadgeActif]}>
              <Text style={[styles.ongletBadgeTexte, onglet === "autres" && styles.ongletBadgeTexteActif]}>
                {autresLocaux.length}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.rechercheBox}>
          <Ionicons name="search" size={15} color={COLORS.grey} />
          <TextInput
            style={styles.rechercheInput}
            placeholder={onglet === "autres" ? "Rechercher un local, un quartier..." : "Rechercher un local, un mandat, un quartier..."}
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
          keyExtractor={(item, index) => String(item.code ?? index)}
          renderItem={({ item }) => (
            <CarteLocalALouer
              local={item}
              user={user}
              autre={onglet === "autres"}
            />
          )}
          ListHeaderComponent={chargement ? null : enTete}
          ListEmptyComponent={
            chargement ? (
              <ActivityIndicator color={COLORS.navy} style={{ marginTop: 30 }} />
            ) : (
              <View style={styles.emptyCard}>
                <View style={styles.emptyIcone}>
                  <Ionicons name={recherche ? "search-outline" : "checkmark-done"} size={26} color={COLORS.navy} />
                </View>
                <Text style={styles.emptyTitle}>
                  {recherche ? "Aucun résultat" : "Aucun local à louer"}
                </Text>
                <Text style={styles.emptyText}>
                  {recherche
                    ? "Aucun local ne correspond à votre recherche."
                    : onglet === "miens"
                      ? "Bonne nouvelle : tous vos locaux sont occupés."
                      : "Aucun autre local vacant pour le moment."}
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
                chargerLocaux();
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
  const jour = formaterDate(date);
  if (dt.getHours() === 0 && dt.getMinutes() === 0) return jour;
  const heure = `${String(dt.getHours()).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")}`;
  return `${jour} à ${heure}`;
};

const formaterPrix = (valeur) => Number(valeur || 0).toLocaleString("fr-FR");

const joursVacance = (date) => {
  const debut = dateValide(date);
  if (!debut) return null;
  const aujourdHui = new Date();
  aujourdHui.setHours(0, 0, 0, 0);
  debut.setHours(0, 0, 0, 0);
  return Math.max(0, Math.floor((aujourdHui - debut) / (1000 * 60 * 60 * 24)));
};

const dureeVacance = (date) => {
  const debut = dateValide(date);
  if (!debut) return "";

  const aujourdHui = new Date();
  aujourdHui.setHours(0, 0, 0, 0);
  debut.setHours(0, 0, 0, 0);

  if (debut.getTime() >= aujourdHui.getTime()) return "Aujourd'hui";

  let mois = (aujourdHui.getFullYear() - debut.getFullYear()) * 12
    + (aujourdHui.getMonth() - debut.getMonth());
  if (aujourdHui.getDate() < debut.getDate()) {
    mois -= 1;
  }

  const dateApresMois = new Date(debut);
  dateApresMois.setMonth(debut.getMonth() + mois);
  const jours = Math.floor((aujourdHui.getTime() - dateApresMois.getTime()) / (1000 * 60 * 60 * 24));

  if (mois <= 0) return `${jours} jour${jours > 1 ? "s" : ""}`;
  if (jours <= 0) return `${mois} mois`;
  return `${mois} mois et ${jours} jour${jours > 1 ? "s" : ""}`;
};

const niveauVacance = (jours) => {
  if (jours === null) return null;
  if (jours < 30) return { couleur: COLORS.green, fond: "#E8F5E9", label: "Récent" };
  if (jours < 90) return { couleur: COLORS.orange, fond: "#FFF3E0", label: "À surveiller" };
  return { couleur: COLORS.danger, fond: "#FDECEA", label: "Longue vacance" };
};

const couleurEtatVisite = (etat) => {
  const e = String(etat || "").toLowerCase();
  if (/(annul|rejet|refus|echec|échec)/.test(e)) return { couleur: COLORS.danger, fond: "#FDECEA" };
  if (/(clotur|clôtur|termin|effectu|execut|exécut|valid|realis|réalis|fait)/.test(e)) {
    return { couleur: COLORS.green, fond: "#E8F5E9" };
  }
  return { couleur: COLORS.orange, fond: "#FFF3E0" };
};

const typeVideo = (url) => {
  const u = String(url || "").toLowerCase();
  if (u.includes("youtube") || u.includes("youtu.be")) return "youtube";
  if (u.includes("tiktok")) return "tiktok";
  return "video";
};

const ouvrirVideo = async (url) => {
  const lien = String(url || "").trim();
  if (!lien) return;
  try {
    await Linking.openURL(lien);
  } catch (e) {
    Alert.alert("Vidéo indisponible", "Impossible d'ouvrir cette vidéo.");
  }
};

const localiser = async (local) => {
  const lat = Number(local?.latitude);
  const lng = Number(local?.longitude);
  if (!lat || !lng) {
    Alert.alert("Localisation indisponible", "Ce local n'a pas encore de coordonnées GPS.");
    return;
  }
  const url = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  try {
    await Linking.openURL(url);
  } catch (e) {
    Alert.alert("Maps indisponible", "Impossible d'ouvrir 【entity-Google Maps¦canonical_name=Google Maps】.");
  }
};

// WhatsApp service client, sans le nom du mandat / mandant
const contacterWhatsApp = async (local, user) => {
  const numero = "225" + WHATSAPP_SERVICE.replace(/[\s+-]/g, "");
  const lieu = [local.mandat_quartier, local.mandat_ville].filter(Boolean).join(", ");
  const lignes = [
    `Bonjour, je suis ${user?.nom_prenom || "un mandant"}, je suis intéressé par ce local à louer :`,
    `Local : ${local.intitule || "Local à louer"}`,
    lieu ? `Lieu : ${lieu}` : null,
    String(local.nombre_piece || "").trim() ? `Pièces : ${local.nombre_piece}` : null,
    `Loyer : ${formaterPrix(local.prix_loyer1)} F CFA`
  ].filter(Boolean);
  const message = encodeURIComponent(lignes.join("\n"));
  try {
    await Linking.openURL(`https://wa.me/${numero}?text=${message}`);
  } catch (e) {
    try {
      await Linking.openURL(`https://api.whatsapp.com/send?phone=${numero}&text=${message}`);
    } catch (e2) {
      Alert.alert("WhatsApp", "Impossible d'ouvrir WhatsApp.");
    }
  }
};

/* ════════════════════════════════════════════════════════════
   3. PETITS ÉLÉMENTS
   ════════════════════════════════════════════════════════════ */

function Puce({ icone, texte, couleur = COLORS.navy, fond = "#EEF1F6" }) {
  return (
    <View style={[styles.puce, { backgroundColor: fond }]}>
      <Ionicons name={icone} size={11} color={couleur} />
      <Text style={[styles.puceTexte, { color: couleur }]} numberOfLines={1}>
        {texte}
      </Text>
    </View>
  );
}

function LigneInfo({ icone, label, valeur }) {
  if (!valeur) return null;
  return (
    <View style={styles.ligneInfo}>
      <Ionicons name={icone} size={12} color={COLORS.grey} />
      <Text style={styles.ligneInfoTexte}>
        {label} : <Text style={styles.ligneInfoValeur}>{valeur}</Text>
      </Text>
    </View>
  );
}

/* ════════════════════════════════════════════════════════════
   4. VISIONNEUSE PLEIN ÉCRAN
   ════════════════════════════════════════════════════════════ */

function VisionneusePleinEcran({ visible, photos, indexInitial, onFermer }) {
  const { width, height } = useWindowDimensions();
  const [index, setIndex] = useState(indexInitial);
  const refScroll = useRef(null);

  useEffect(() => {
    if (visible) {
      setIndex(indexInitial);
      const timer = setTimeout(() => {
        refScroll.current?.scrollTo({ x: indexInitial * width, animated: false });
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [visible, indexInitial, width]);

  if (!visible) return null;

  const aller = (i) => {
    setIndex(i);
    refScroll.current?.scrollTo({ x: i * width, animated: true });
  };

  return (
    <Modal visible={visible} transparent={false} animationType="fade" onRequestClose={onFermer}>
      <View style={styles.visionneuseFond}>
        <View style={styles.visionneuseBarre}>
          <Text style={styles.visionneuseCompteur}>
            {index + 1} / {photos.length}
          </Text>
          <TouchableOpacity style={styles.visionneuseFermer} onPress={onFermer} activeOpacity={0.8}>
            <Ionicons name="close" size={22} color={COLORS.white} />
          </TouchableOpacity>
        </View>

        <ScrollView
          ref={refScroll}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        >
          {photos.map((photo, i) => (
            <Image
              key={`plein-${i}`}
              source={{ uri: photo }}
              style={{ width, height: height - 110 }}
              resizeMode="contain"
            />
          ))}
        </ScrollView>

        <View style={styles.visionneuseFleches}>
          <TouchableOpacity
            style={[styles.visionneuseFleche, index === 0 && styles.desactive]}
            disabled={index === 0}
            onPress={() => aller(index - 1)}
          >
            <Ionicons name="chevron-back" size={22} color={COLORS.white} />
          </TouchableOpacity>
          <Text style={styles.visionneuseAide}>Faites glisser pour voir les autres photos</Text>
          <TouchableOpacity
            style={[styles.visionneuseFleche, index === photos.length - 1 && styles.desactive]}
            disabled={index === photos.length - 1}
            onPress={() => aller(index + 1)}
          >
            <Ionicons name="chevron-forward" size={22} color={COLORS.white} />
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

/* ════════════════════════════════════════════════════════════
   5. DÉTAIL DES VISITES
   ════════════════════════════════════════════════════════════ */

function CarteVisite({ visite, numero }) {
  const etat = couleurEtatVisite(visite.etat);

  return (
    <View style={styles.visiteCard}>
      <View style={styles.visiteEntete}>
        <View style={styles.visiteNumero}>
          <Text style={styles.visiteNumeroTexte}>{numero}</Text>
        </View>
        <View style={styles.flex1}>
          <Text style={styles.visiteClient} numberOfLines={1}>
            {visite.client || "Client non renseigné"}
          </Text>
          <Text style={styles.visiteDate}>
            {visite.date_visite ? formaterDateHeure(visite.date_visite) : "Date de visite non renseignée"}
          </Text>
        </View>
        {!!visite.etat && (
          <View style={[styles.etatPill, { backgroundColor: etat.fond }]}>
            <Text style={[styles.etatTexte, { color: etat.couleur }]}>{visite.etat}</Text>
          </View>
        )}
      </View>

      <View style={styles.visiteCorps}>
        <LigneInfo icone="bookmark-outline" label="Type de réservation" valeur={visite.type_reservation} />
        <LigneInfo icone="calendar-outline" label="Réservé le" valeur={formaterDate(visite.date_reservation)} />
        <LigneInfo icone="person-outline" label="Visite effectuée par" valeur={visite.effectuee_par} />

        {!!visite.commentaire && (
          <View style={styles.commentaireBox}>
            <Text style={styles.commentaireTitre}>Compte rendu de la visite</Text>
            <Text style={styles.commentaireTexte}>{visite.commentaire}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

function FenetreVisites({ visible, local, onFermer }) {
  const visites = Array.isArray(local.visites) ? local.visites : [];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onFermer}>
      <View style={styles.fenetreFond}>
        <Pressable style={styles.flex1} onPress={onFermer} />
        <View style={styles.fenetre}>
          <View style={styles.fenetrePoignee} />

          <View style={styles.fenetreEntete}>
            <View style={styles.flex1}>
              <Text style={styles.fenetreTitre}>Détail des visites</Text>
              <Text style={styles.fenetreSousTitre} numberOfLines={1}>
                {local.intitule}
              </Text>
            </View>
            <TouchableOpacity style={styles.fenetreFermer} onPress={onFermer} hitSlop={8}>
              <Ionicons name="close" size={18} color={COLORS.navy} />
            </TouchableOpacity>
          </View>

          <View style={styles.fenetreResume}>
            <Puce
              icone="bookmark"
              texte={`${local.nombre_reservations || 0} réservation(s)`}
              couleur={COLORS.purple}
              fond="#F0EBFF"
            />
            <Puce
              icone="walk"
              texte={`${visites.length} visite(s)`}
              couleur={COLORS.blue}
              fond="#EAF2FF"
            />
          </View>

          <ScrollView contentContainerStyle={styles.fenetreListe} showsVerticalScrollIndicator={false}>
            {visites.length === 0 ? (
              <View style={styles.fenetreVide}>
                <Ionicons name="walk-outline" size={28} color={COLORS.grey} />
                <Text style={styles.emptyText}>Aucune visite effectuée sur ce local.</Text>
              </View>
            ) : (
              visites.map((visite, i) => (
                <CarteVisite key={String(visite.id ?? i)} visite={visite} numero={visites.length - i} />
              ))
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

/* ════════════════════════════════════════════════════════════
   6. CARTE D'UN LOCAL À LOUER
   ════════════════════════════════════════════════════════════ */

function CarteLocalALouer({ local, user, autre }) {
  const { width } = useWindowDimensions();
  const largeurPhoto = width - 24;

  const refGalerie = useRef(null);
  const [photoActive, setPhotoActive] = useState(0);
  const [visionneuseOuverte, setVisionneuseOuverte] = useState(false);
  const [photoVisionneuse, setPhotoVisionneuse] = useState(0);
  const [detailsOuverts, setDetailsOuverts] = useState(false);
  const [visitesOuvertes, setVisitesOuvertes] = useState(false);

  const photos = Array.isArray(local.photos) ? local.photos : [];
  const videoUrl = String(local.url || "").trim();
  const type = typeVideo(videoUrl);
  const dateFin = formaterDate(local.date_fin_dernier_contrat);
  const duree = dureeVacance(local.date_fin_dernier_contrat);
  const niveau = niveauVacance(joursVacance(local.date_fin_dernier_contrat));
  const lieu = [local.mandat_quartier, local.mandat_ville].filter(Boolean).join(", ");
  const details = String(local.details || "").trim();
  const pieces = String(local.nombre_piece || "").trim();
  const loyer2 = Number(local.prix_loyer2 || 0);
  const localisable = !!local.localisable && !!Number(local.latitude) && !!Number(local.longitude);
  const nbReservations = Number(local.nombre_reservations || 0);
  const nbVisites = Number(local.nombre_visites ?? (Array.isArray(local.visites) ? local.visites.length : 0));
  const derniereVisite = formaterDate(local.derniere_visite);

  const ouvrirVisionneuse = (index) => {
    setPhotoVisionneuse(index);
    setVisionneuseOuverte(true);
  };

  const allerPhoto = (index) => {
    setPhotoActive(index);
    refGalerie.current?.scrollTo({ x: index * largeurPhoto, animated: true });
  };

  const partager = async () => {
    const lignes = [
      `🏠 ${local.intitule}`,
      lieu ? `📍 ${lieu}` : null,
      pieces ? `🚪 ${pieces} pièce(s)` : null,
      `💰 Loyer : ${formaterPrix(local.prix_loyer1)} F CFA`,
      videoUrl ? `🎬 Vidéo : ${videoUrl}` : null
    ].filter(Boolean);
    try {
      await Share.share({ message: lignes.join("\n") });
    } catch (e) {
      console.log("Erreur partage :", e);
    }
  };

  return (
    <View style={styles.card}>
      {photos.length > 0 ? (
        <View>
          <ScrollView
            ref={refGalerie}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) =>
              setPhotoActive(Math.round(e.nativeEvent.contentOffset.x / largeurPhoto))
            }
          >
            {photos.map((photo, i) => (
              <Pressable key={`${local.code}-photo-${i}`} onPress={() => ouvrirVisionneuse(i)}>
                <Image source={{ uri: photo }} style={[styles.photo, { width: largeurPhoto }]} resizeMode="cover" />
              </Pressable>
            ))}
          </ScrollView>

          <View style={styles.voileBas} pointerEvents="none" />

          <View style={styles.overlayHaut} pointerEvents="box-none">
            <View style={styles.badgeVacant}>
              <View style={styles.pointBlanc} />
              <Text style={styles.badgeVacantText}>Vacant</Text>
            </View>
            <TouchableOpacity style={styles.boutonRond} onPress={() => ouvrirVisionneuse(photoActive)}>
              <Ionicons name="expand" size={14} color={COLORS.white} />
            </TouchableOpacity>
          </View>

          <View style={styles.overlayBas} pointerEvents="box-none">
            <View style={styles.pilluleSombre}>
              <Ionicons name="images-outline" size={12} color={COLORS.white} />
              <Text style={styles.pilluleTexte}>
                {photoActive + 1}/{photos.length}
              </Text>
            </View>
            <View style={styles.overlayBasDroite}>
              {localisable && (
                <TouchableOpacity style={styles.pilluleSombre} activeOpacity={0.85} onPress={() => localiser(local)}>
                  <Ionicons name="location" size={13} color={COLORS.white} />
                  <Text style={styles.pilluleTexte}>Localiser</Text>
                </TouchableOpacity>
              )}
              {!!videoUrl && (
                <TouchableOpacity style={styles.pilluleSombre} activeOpacity={0.85} onPress={() => ouvrirVideo(videoUrl)}>
                  <Ionicons
                    name={type === "youtube" ? "logo-youtube" : type === "tiktok" ? "logo-tiktok" : "play-circle"}
                    size={13}
                    color={COLORS.white}
                  />
                  <Text style={styles.pilluleTexte}>Vidéo</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      ) : (
        <View style={styles.sansPhoto}>
          <Ionicons name="image-outline" size={30} color={COLORS.grey} />
          <Text style={styles.sansPhotoText}>Aucune photo disponible</Text>
        </View>
      )}

      {photos.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.miniaturesRow}>
          {photos.map((photo, index) => (
            <Pressable key={`${local.code}-mini-${index}`} onPress={() => allerPhoto(index)}>
              <Image
                source={{ uri: photo }}
                style={[styles.miniature, index === photoActive && styles.miniatureActive]}
                resizeMode="cover"
              />
            </Pressable>
          ))}
        </ScrollView>
      )}

      <VisionneusePleinEcran
        visible={visionneuseOuverte}
        photos={photos}
        indexInitial={photoVisionneuse}
        onFermer={() => setVisionneuseOuverte(false)}
      />

      <FenetreVisites
        visible={visitesOuvertes}
        local={local}
        onFermer={() => setVisitesOuvertes(false)}
      />

      <View style={styles.cardContenu}>
        <Text style={styles.intitule} numberOfLines={2}>
          {local.intitule}
        </Text>

        {!!lieu && (
          <View style={styles.lieuRow}>
            <Ionicons name="location" size={12} color={COLORS.gold} />
            <Text style={styles.lieu} numberOfLines={1}>
              {lieu}
            </Text>
          </View>
        )}

        {/* Puces : mandat masqué pour les autres locaux */}
        <View style={styles.pucesRow}>
          {!autre && !!String(local.mandat_intitule || "").trim() && (
            <Puce icone="document-text-outline" texte={local.mandat_intitule} />
          )}
          {!!pieces && <Puce icone="grid-outline" texte={`${pieces} pièce(s)`} />}
          {localisable && (
            <Puce icone="navigate-outline" texte="Localisable" couleur={COLORS.green} fond="#E8F5E9" />
          )}
        </View>

        {/* Prix : loyer 1 seul et bien positionné pour les autres */}
        {autre ? (
          <View style={styles.prixRow}>
            <View style={[styles.prixBox, styles.prixPrincipal, styles.prixBoxAutre]}>
              <Text style={[styles.prixLabel, { color: "#CBD5E1" }]}>Loyer</Text>
              <Text style={[styles.prixValeur, { color: COLORS.white }]}>
                {formaterPrix(local.prix_loyer1)} <Text style={styles.prixDevise}>F CFA</Text>
              </Text>
            </View>
            <View style={styles.prixBoxVide} />
          </View>
        ) : (
          <View style={styles.prixRow}>
            <View style={[styles.prixBox, styles.prixPrincipal]}>
              <Text style={[styles.prixLabel, { color: "#CBD5E1" }]}>Prix loyer 1</Text>
              <Text style={[styles.prixValeur, { color: COLORS.white }]}>
                {formaterPrix(local.prix_loyer1)} <Text style={styles.prixDevise}>F CFA</Text>
              </Text>
            </View>
            <View style={styles.prixBox}>
              <Text style={styles.prixLabel}>Prix loyer 2</Text>
              <Text style={styles.prixValeur}>
                {loyer2 > 0 ? formaterPrix(loyer2) : "—"}{" "}
                {loyer2 > 0 && <Text style={[styles.prixDevise, { color: COLORS.grey }]}>F CFA</Text>}
              </Text>
            </View>
          </View>
        )}

        {!!dateFin && niveau && (
          <View style={[styles.vacanceBox, { backgroundColor: niveau.fond, borderLeftColor: niveau.couleur }]}>
            <Ionicons name="time-outline" size={18} color={niveau.couleur} />
            <View style={styles.flex1}>
              <Text style={[styles.vacanceDuree, { color: niveau.couleur }]}>
                Vacant depuis {duree === "Aujourd'hui" ? "aujourd'hui" : duree}
              </Text>
              <Text style={styles.vacanceDate}>Fin du dernier contrat : {dateFin}</Text>
            </View>
            <View style={[styles.niveauPill, { backgroundColor: niveau.couleur }]}>
              <Text style={styles.niveauTexte}>{niveau.label}</Text>
            </View>
          </View>
        )}

        <View style={styles.activiteBox}>
          <View style={styles.activiteRow}>
            <View style={styles.activiteItem}>
              <View style={[styles.activiteIcone, { backgroundColor: "#F0EBFF" }]}>
                <Ionicons name="bookmark" size={14} color={COLORS.purple} />
              </View>
              <View>
                <Text style={styles.activiteValeur}>{nbReservations}</Text>
                <Text style={styles.activiteLabel}>Réservation(s)</Text>
              </View>
            </View>

            <View style={styles.activiteSeparateur} />

            <View style={styles.activiteItem}>
              <View style={[styles.activiteIcone, { backgroundColor: "#EAF2FF" }]}>
                <Ionicons name="walk" size={14} color={COLORS.blue} />
              </View>
              <View>
                <Text style={styles.activiteValeur}>{nbVisites}</Text>
                <Text style={styles.activiteLabel}>Visite(s)</Text>
              </View>
            </View>
          </View>

          {!!derniereVisite && (
            <Text style={styles.derniereVisite}>Dernière visite : {derniereVisite}</Text>
          )}

          <TouchableOpacity
            style={[styles.boutonVisites, nbVisites === 0 && styles.desactive]}
            activeOpacity={0.8}
            disabled={nbVisites === 0}
            onPress={() => setVisitesOuvertes(true)}
          >
            <Text style={styles.boutonVisitesTexte}>
              {nbVisites === 0 ? "Aucune visite pour le moment" : "Voir le détail des visites"}
            </Text>
            {nbVisites > 0 && <Ionicons name="chevron-forward" size={13} color={COLORS.blue} />}
          </TouchableOpacity>
        </View>

        {!!details && (
          <View style={styles.detailsBox}>
            <Text style={styles.detailsTitre}>Description</Text>
            <Text style={styles.details} numberOfLines={detailsOuverts ? undefined : 3}>
              {details}
            </Text>
            {details.length > 120 && (
              <TouchableOpacity onPress={() => setDetailsOuverts(!detailsOuverts)} hitSlop={8}>
                <Text style={styles.voirPlus}>{detailsOuverts ? "Voir moins" : "Voir plus"}</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        <View style={styles.actionsRow}>
          <TouchableOpacity style={styles.boutonSecondaire} activeOpacity={0.8} onPress={partager}>
            <Ionicons name="share-social-outline" size={14} color={COLORS.navy} />
            <Text style={styles.boutonSecondaireTexte}>Partager</Text>
          </TouchableOpacity>
          {localisable && (
            <TouchableOpacity style={styles.boutonSecondaire} activeOpacity={0.8} onPress={() => localiser(local)}>
              <Ionicons name="navigate" size={14} color={COLORS.navy} />
              <Text style={styles.boutonSecondaireTexte}>Localiser</Text>
            </TouchableOpacity>
          )}
          {!!videoUrl && (
            <TouchableOpacity style={styles.boutonPrincipal} activeOpacity={0.8} onPress={() => ouvrirVideo(videoUrl)}>
              <Ionicons name="play-circle" size={14} color={COLORS.white} />
              <Text style={styles.boutonPrincipalTexte}>Voir la vidéo</Text>
            </TouchableOpacity>
          )}
        </View>

        {autre && (
          <TouchableOpacity
            style={styles.boutonWhatsApp}
            activeOpacity={0.85}
            onPress={() => contacterWhatsApp(local, user)}
          >
            <Ionicons name="logo-whatsapp" size={16} color={COLORS.white} />
            <Text style={styles.boutonWhatsAppTexte}>Contacter sur WhatsApp</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

/* ════════════════════════════════════════════════════════════
   7. STYLES (en dernier)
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
  desactive: { opacity: 0.45 },

  onglets: {
    flexDirection: "row",
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10
  },
  onglet: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 8,
    borderRadius: 9
  },
  ongletActif: { backgroundColor: COLORS.navy },
  ongletTexte: { fontSize: 12, fontWeight: "800", color: COLORS.grey },
  ongletTexteActif: { color: COLORS.white },
  ongletBadge: {
    minWidth: 20,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
    backgroundColor: COLORS.light,
    alignItems: "center"
  },
  ongletBadgeActif: { backgroundColor: "rgba(255,255,255,0.25)" },
  ongletBadgeTexte: { fontSize: 10, fontWeight: "800", color: COLORS.grey },
  ongletBadgeTexteActif: { color: COLORS.white },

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
  total: { color: COLORS.grey, fontSize: 11, fontWeight: "700", marginBottom: 8 },

  card: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    marginBottom: 14,
    overflow: "hidden",
    shadowColor: COLORS.navy,
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3
  },
  photo: { height: 210 },
  voileBas: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 50,
    backgroundColor: "rgba(0,0,0,0.25)"
  },
  overlayHaut: {
    position: "absolute",
    top: 10,
    left: 10,
    right: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  overlayBas: {
    position: "absolute",
    bottom: 10,
    left: 10,
    right: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  overlayBasDroite: { flexDirection: "row", gap: 6 },
  badgeVacant: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.orange,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12
  },
  pointBlanc: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.white },
  badgeVacantText: { color: COLORS.white, fontSize: 10, fontWeight: "800" },
  boutonRond: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center"
  },
  pilluleSombre: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(0,0,0,0.6)",
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 14
  },
  pilluleTexte: { color: COLORS.white, fontSize: 10, fontWeight: "800" },

  miniaturesRow: { flexDirection: "row", gap: 6, paddingHorizontal: 10, paddingTop: 8 },
  miniature: {
    width: 58,
    height: 42,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "transparent",
    opacity: 0.55
  },
  miniatureActive: { borderColor: COLORS.gold, opacity: 1 },

  sansPhoto: {
    height: 120,
    backgroundColor: "#EEF1F5",
    alignItems: "center",
    justifyContent: "center"
  },
  sansPhotoText: { color: COLORS.grey, fontSize: 11, marginTop: 4 },

  cardContenu: { padding: 12 },
  intitule: { fontSize: 14.5, fontWeight: "900", color: COLORS.navy },
  lieuRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 },
  lieu: { flex: 1, color: COLORS.grey, fontSize: 11 },

  pucesRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 },
  puce: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    maxWidth: "100%"
  },
  puceTexte: { fontSize: 10, fontWeight: "700", flexShrink: 1 },

  prixRow: { flexDirection: "row", gap: 8, marginTop: 10 },
  prixBox: {
    flex: 1,
    backgroundColor: "#EAF2FF",
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 9
  },
  prixPrincipal: { backgroundColor: COLORS.navy },
  prixBoxAutre: { flex: 1 },
  prixBoxVide: { flex: 1 },
  prixLabel: { color: COLORS.grey, fontSize: 9.5, fontWeight: "700" },
  prixValeur: { color: COLORS.navy, fontSize: 15, fontWeight: "900", marginTop: 2 },
  prixDevise: { fontSize: 9.5, fontWeight: "700", color: "#CBD5E1" },

  vacanceBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 12,
    borderLeftWidth: 3,
    paddingHorizontal: 10,
    paddingVertical: 9,
    marginTop: 10
  },
  vacanceDuree: { fontSize: 11.5, fontWeight: "800" },
  vacanceDate: { color: COLORS.grey, fontSize: 10, marginTop: 1 },
  niveauPill: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 8 },
  niveauTexte: { color: COLORS.white, fontSize: 9, fontWeight: "800" },

  activiteBox: {
    marginTop: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 10
  },
  activiteRow: { flexDirection: "row", alignItems: "center" },
  activiteItem: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8 },
  activiteSeparateur: { width: 1, height: 30, backgroundColor: "#EEF1F5", marginHorizontal: 8 },
  activiteIcone: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center"
  },
  activiteValeur: { color: COLORS.navy, fontSize: 15, fontWeight: "900" },
  activiteLabel: { color: COLORS.grey, fontSize: 9.5, fontWeight: "700" },
  derniereVisite: { color: COLORS.grey, fontSize: 10, marginTop: 8 },
  boutonVisites: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: "#EAF2FF",
    borderRadius: 9,
    paddingVertical: 7,
    marginTop: 8
  },
  boutonVisitesTexte: { color: COLORS.blue, fontSize: 10.5, fontWeight: "800" },

  detailsBox: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: "#EEF1F5" },
  detailsTitre: { color: COLORS.navy, fontSize: 11, fontWeight: "800", marginBottom: 3 },
  details: { color: COLORS.grey, fontSize: 11, lineHeight: 16 },
  voirPlus: { color: COLORS.blue, fontSize: 10.5, fontWeight: "800", marginTop: 4 },

  actionsRow: { flexDirection: "row", gap: 8, marginTop: 12 },
  boutonSecondaire: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    borderWidth: 1,
    borderColor: COLORS.navy,
    borderRadius: 10,
    paddingVertical: 8
  },
  boutonSecondaireTexte: { color: COLORS.navy, fontSize: 11, fontWeight: "800" },
  boutonPrincipal: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: COLORS.navy,
    borderRadius: 10,
    paddingVertical: 8
  },
  boutonPrincipalTexte: { color: COLORS.white, fontSize: 11, fontWeight: "800" },

  boutonWhatsApp: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    backgroundColor: COLORS.whatsapp,
    borderRadius: 10,
    paddingVertical: 10,
    marginTop: 10
  },
  boutonWhatsAppTexte: { color: COLORS.white, fontSize: 12, fontWeight: "900" },

  fenetreFond: { flex: 1, backgroundColor: "rgba(10,42,94,0.45)" },
  fenetre: {
    maxHeight: "82%",
    backgroundColor: COLORS.light,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 8
  },
  fenetrePoignee: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#CBD5E1",
    marginBottom: 8
  },
  fenetreEntete: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14 },
  fenetreTitre: { color: COLORS.navy, fontSize: 14, fontWeight: "900" },
  fenetreSousTitre: { color: COLORS.grey, fontSize: 11, marginTop: 1 },
  fenetreFermer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center"
  },
  fenetreResume: { flexDirection: "row", gap: 6, paddingHorizontal: 14, marginTop: 10 },
  fenetreListe: { padding: 14, paddingBottom: 30 },
  fenetreVide: { alignItems: "center", paddingVertical: 30, gap: 6 },

  visiteCard: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden"
  },
  visiteEntete: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#EEF1F5"
  },
  visiteNumero: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.navy,
    alignItems: "center",
    justifyContent: "center"
  },
  visiteNumeroTexte: { color: COLORS.white, fontSize: 11, fontWeight: "900" },
  visiteClient: { color: COLORS.navy, fontSize: 12.5, fontWeight: "800" },
  visiteDate: { color: COLORS.grey, fontSize: 10, marginTop: 1 },
  etatPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, maxWidth: 110 },
  etatTexte: { fontSize: 9.5, fontWeight: "800" },
  visiteCorps: { padding: 10, gap: 5 },

  ligneInfo: { flexDirection: "row", alignItems: "center", gap: 6 },
  ligneInfoTexte: { color: COLORS.grey, fontSize: 10.5, flex: 1 },
  ligneInfoValeur: { color: COLORS.navy, fontWeight: "700" },

  commentaireBox: {
    backgroundColor: "#F6F8FB",
    borderRadius: 10,
    padding: 9,
    marginTop: 4
  },
  commentaireTitre: { color: COLORS.navy, fontSize: 10.5, fontWeight: "800", marginBottom: 2 },
  commentaireTexte: { color: COLORS.grey, fontSize: 10.5, lineHeight: 15 },

  visionneuseFond: { flex: 1, backgroundColor: COLORS.black, paddingTop: 40 },
  visionneuseBarre: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 8
  },
  visionneuseCompteur: { color: COLORS.white, fontSize: 13, fontWeight: "800" },
  visionneuseFermer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center"
  },
  visionneuseFleches: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingBottom: 16
  },
  visionneuseFleche: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center"
  },
  visionneuseAide: { color: COLORS.grey, fontSize: 10, textAlign: "center", flex: 1 },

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