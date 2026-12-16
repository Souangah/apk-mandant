import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef
} from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Linking,
  Alert,
  Modal,
  Image,
  Platform,
  SafeAreaView
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { WebView } from "react-native-webview";

import Header from "../../config/header";
import { useGlobalUser } from "../../config/global-user";

const COLORS = {
  navy: "#0A2A5E",
  blue: "#0B5ED7",
  gold: "#D9A441",
  grey: "#8A94A6",
  light: "#F2F4F7",
  white: "#FFFFFF",
  border: "#E6EAF0",
  danger: "#E53935",
  orange: "#E67E22",
  green: "#2E7D32",
  sombre: "#111111"
};

const API_ARCHIVES = "https://sidney-espace.sidneyespace.com/api/archives-mandant.php";

const EXTENSIONS_IMAGE = ["jpg", "jpeg", "png", "gif", "webp", "bmp", "heic", "heif"];
const EXTENSIONS_OFFICE = ["doc", "docx", "xls", "xlsx", "ppt", "pptx", "odt", "ods", "txt", "csv"];
const ESSAIS_MAX = 3; // rechargements automatiques si la page Android reste blanche

// ✅ PDF sur Android : affichage par PDF.js (le PDF est téléchargé par l'application,
//    puis dessiné page par page dans la WebView — plus de dépendance à Google Viewer)
const PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
const PDFJS_WORKER = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

// ✅ Valeurs de la colonne archivage.accuse_reception
const ACCUSE_EN_ATTENTE = "En attente";
const ACCUSE_OUI = "Oui";

/* ════════════════════════════════════════════════════════════
   1. FONCTION PRINCIPALE
   ════════════════════════════════════════════════════════════ */

export default function ArchivesMandant() {
  const navigation = useNavigation();
  const route = useRoute();
  const { user } = useGlobalUser();

  const [archives, setArchives] = useState([]);
  const [recherche, setRecherche] = useState("");
  const [chargement, setChargement] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [documentOuvert, setDocumentOuvert] = useState(null);
  const [accuseEnCours, setAccuseEnCours] = useState(null); // archivage_id en cours d'envoi

  // Document à ouvrir directement (ex. depuis une notification : params { archivage_id })
  const archivageCible = route?.params?.archivage_id ? String(route.params.archivage_id) : null;
  const cibleOuverte = useRef(false);

  const charger = useCallback(async () => {
    if (!user?.matricule) {
      setChargement(false);
      setRefreshing(false);
      return;
    }
    try {
      const res = await fetch(`${API_ARCHIVES}?matricule=${encodeURIComponent(user.matricule)}`);
      const data = await res.json();
      if (data.success) setArchives(data.archives || []);
    } catch (e) {
      console.log("Erreur archives :", e);
    } finally {
      setChargement(false);
      setRefreshing(false);
    }
  }, [user?.matricule]);

  useEffect(() => {
    charger();
  }, [charger]);

  // Ouverture automatique du document visé par la notification
  useEffect(() => {
    if (!archivageCible || cibleOuverte.current || archives.length === 0) return;
    const doc = archives.find((a) => String(a.archivage_id) === archivageCible);
    if (doc) {
      cibleOuverte.current = true;
      ouvrirDocument(doc);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [archivageCible, archives]);

  const liste = useMemo(() => {
    const texte = recherche.trim().toLowerCase();
    if (texte === "") return archives;
    return archives.filter((a) =>
      [a.titre, a.description, a.mandat_intitule, a.document, a.saisi_par_nom]
        .some((v) => String(v || "").toLowerCase().includes(texte))
    );
  }, [archives, recherche]);

  const nbEnAttente = useMemo(() => archives.filter(enAttenteAccuse).length, [archives]);

  // ✅ Un document dont la réception n'est pas confirmée ne peut pas être ouvert
  const ouvrirDocument = (item) => {
    if (enAttenteAccuse(item)) {
      Alert.alert(
        "Document verrouillé",
        `Pour ouvrir « ${item.titre || "ce document"} », vous devez d'abord en accuser réception.`,
        [
          { text: "Annuler", style: "cancel" },
          { text: "Accuser réception et ouvrir", onPress: () => envoyerAccuse(item, true) }
        ]
      );
      return;
    }
    if (!item.document_url) {
      Alert.alert("Document", "Aucun fichier joint à ce document.");
      return;
    }
    setDocumentOuvert(item);
  };

  // ─── ✅ ACCUSER RÉCEPTION : accuse_reception passe à « Oui » ───
  const envoyerAccuse = async (item, ouvrirApres = false) => {
    setAccuseEnCours(item.archivage_id);
    try {
      const res = await fetch(API_ARCHIVES, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          action: "accuser_reception",
          archivage_id: item.archivage_id,
          matricule: user?.matricule
        })
      });
      const data = await res.json();

      if (data.success) {
        const valeur = data.accuse_reception || ACCUSE_OUI;
        const urlDoc = data.document_url || null;
        const docDeverrouille = {
          ...item,
          accuse_reception: valeur,
          en_attente_accuse: false,
          document_verrouille: false,
          document_url: urlDoc,
          document: urlDoc ? nomFichier(urlDoc) : item.document
        };
        setArchives((liste) =>
          liste.map((a) => (String(a.archivage_id) === String(item.archivage_id) ? docDeverrouille : a))
        );

        if (!urlDoc) {
          Alert.alert("Accusé de réception", (data.message || "Réception confirmée.") + "\nAucun fichier n'est joint à ce document.");
        } else if (ouvrirApres) {
          setDocumentOuvert(docDeverrouille);   // ✅ ouverture directe après l'accusé
        } else {
          Alert.alert("Accusé de réception", data.message || "Réception du document confirmée.", [
            { text: "Plus tard", style: "cancel" },
            { text: "Ouvrir le document", onPress: () => setDocumentOuvert(docDeverrouille) }
          ]);
        }
      } else {
        Alert.alert("Accusé de réception", data.message || "Impossible de confirmer la réception.");
      }
    } catch (e) {
      console.log("Erreur accusé de réception :", e);
      Alert.alert("Accusé de réception", "Vérifiez votre connexion puis réessayez.");
    } finally {
      setAccuseEnCours(null);
    }
  };

  const accuserReception = (item) => {
    if (accuseEnCours) return;
    Alert.alert(
      "Accuser réception",
      `Confirmez-vous avoir bien reçu le document « ${item.titre || nomFichier(item.document)} » ?`,
      [
        { text: "Annuler", style: "cancel" },
        { text: "Oui, j'ai reçu", onPress: () => envoyerAccuse(item, false) }
      ]
    );
  };

  return (
    <View style={styles.screen}>
      <Header title="Mes archives" showBack={true} onBack={() => navigation.goBack()} />

      <View style={styles.sheet}>
        {/* Recherche */}
        <View style={styles.rechercheBox}>
          <Ionicons name="search" size={15} color={COLORS.grey} />
          <TextInput
            style={styles.rechercheInput}
            placeholder="Rechercher un document, un mandat..."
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
          keyExtractor={(item, index) => String(item.archivage_id ?? index)}
          renderItem={({ item }) => (
            <CarteArchive
              item={item}
              onOuvrir={() => ouvrirDocument(item)}
              onAccuser={() => accuserReception(item)}
              envoiEnCours={String(accuseEnCours) === String(item.archivage_id)}
            />
          )}
          extraData={accuseEnCours}
          ListHeaderComponent={
            chargement ? null : (
              <View>
                <Text style={styles.total}>
                  {liste.length} document(s) {recherche ? "trouvé(s)" : "enregistré(s)"}
                </Text>
                {nbEnAttente > 0 && (
                  <View style={styles.bandeauAttente}>
                    <Ionicons name="alert-circle" size={15} color={COLORS.orange} />
                    <Text style={styles.bandeauAttenteTexte}>
                      {nbEnAttente} document(s) en attente de votre accusé de réception
                    </Text>
                  </View>
                )}
              </View>
            )
          }
          ListEmptyComponent={
            chargement ? (
              <ActivityIndicator color={COLORS.navy} style={{ marginTop: 30 }} />
            ) : (
              <View style={styles.emptyCard}>
                <Ionicons name="folder-open-outline" size={28} color={COLORS.navy} />
                <Text style={styles.emptyTitle}>Aucun document</Text>
                <Text style={styles.emptyText}>
                  {recherche
                    ? "Aucun document ne correspond à votre recherche."
                    : "Aucun document n'est encore enregistré sur votre compte."}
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

      {/* ─── VISIONNEUSE INTERNE (image ou PDF) ─── */}
      <VisionneuseDocument document={documentOuvert} onFermer={() => setDocumentOuvert(null)} />
    </View>
  );
}

/* ════════════════════════════════════════════════════════════
   2. FONCTIONS UTILES
   ════════════════════════════════════════════════════════════ */

const formaterDate = (date) => {
  const d = String(date || "").trim();
  if (!d || d.startsWith("0000-00-00")) return "";
  const dt = new Date(d.replace(" ", "T"));
  if (isNaN(dt.getTime())) return "";
  return dt.toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" });
};

const nomFichier = (document) => {
  const d = String(document || "").trim();
  if (!d) return "Document sans nom";
  const parties = d.split("/");
  return parties[parties.length - 1];
};

// ✅ Accusé de réception en attente ? (vide ou « En attente » = oui ; « Oui » = non)
const enAttenteAccuse = (item) => {
  if (item?.document_verrouille === true) return true;
  if (typeof item?.en_attente_accuse === "boolean") return item.en_attente_accuse;
  const v = String(item?.accuse_reception || "").trim().toLowerCase();
  return v === "" || v === ACCUSE_EN_ATTENTE.toLowerCase();
};

// Extension : champ "extension" de l'API, sinon déduite du nom / de l'URL
const extensionDe = (item) => {
  const ext = String(item?.extension || "").trim().toLowerCase().replace(".", "");
  if (ext) return ext;
  const source = String(item?.document || item?.document_url || "").split("?")[0];
  const morceaux = source.split(".");
  return morceaux.length > 1 ? morceaux[morceaux.length - 1].toLowerCase() : "";
};

// Type d'affichage : "image" | "pdf" | "office" | "autre"
const typeDocument = (item) => {
  const ext = extensionDe(item);
  if (EXTENSIONS_IMAGE.includes(ext)) return "image";
  if (ext === "pdf") return "pdf";
  if (EXTENSIONS_OFFICE.includes(ext)) return "office";
  return "autre";
};

const styleType = (type) => {
  if (type === "image") return { icone: "image", couleur: COLORS.green, fond: "#E8F5E9" };
  if (type === "pdf") return { icone: "document-text", couleur: COLORS.danger, fond: "#FDECEA" };
  return { icone: "document-outline", couleur: COLORS.blue, fond: "#EAF2FF" };
};

const visionneuseGoogle = (url) =>
  `https://docs.google.com/gview?embedded=1&url=${encodeURIComponent(url)}`;

// Page HTML qui affiche l'image avec zoom au doigt (iOS + Android)
const htmlImage = (url) => {
  const src = String(url).replace(/"/g, "&quot;");
  return `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=6, user-scalable=yes">
<style>
  html, body { margin: 0; padding: 0; height: 100%; background: ${COLORS.sombre}; }
  body { display: flex; align-items: center; justify-content: center; }
  img { max-width: 100%; max-height: 100%; object-fit: contain; }
</style>
</head>
<body>
  <img src="${src}"
       onload="window.ReactNativeWebView.postMessage('ok')"
       onerror="window.ReactNativeWebView.postMessage('erreur')" />
</body>
</html>`;
};

// ✅ Page HTML qui dessine le PDF (reçu en base64) avec PDF.js — zoom au doigt possible
const htmlPdf = (base64) => `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=5, user-scalable=yes">
<style>
  html, body { margin: 0; padding: 0; background: #525659; }
  #pages { padding: 8px 0 40px; }
  canvas { display: block; margin: 0 auto 8px; background: #fff; width: calc(100% - 16px); height: auto;
           box-shadow: 0 1px 4px rgba(0,0,0,0.4); }
  #info { position: fixed; bottom: 10px; right: 10px; background: rgba(0,0,0,0.65); color: #fff;
          font: 12px sans-serif; padding: 4px 10px; border-radius: 12px; }
</style>
<script src="${PDFJS}"></script>
<script src="${PDFJS_WORKER}"></script>
</head>
<body>
<div id="pages"></div>
<div id="info">Ouverture…</div>
<script>
(function () {
  function msg(m) { if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(m); }
  try {
    var lib = window.pdfjsLib || window["pdfjs-dist/build/pdf"];
    if (!lib) { msg("erreur"); return; }
    // pdf.worker chargé ci-dessus : PDF.js travaille sans « worker » séparé (fiable dans une WebView)
    var brut = atob("${base64}");
    var octets = new Uint8Array(brut.length);
    for (var i = 0; i < brut.length; i++) octets[i] = brut.charCodeAt(i);

    lib.getDocument({ data: octets }).promise.then(function (pdf) {
      var conteneur = document.getElementById("pages");
      var info = document.getElementById("info");
      var largeur = (window.innerWidth || 360) - 16;
      var ratio = Math.min(window.devicePixelRatio || 1, 2);
      var num = 1;

      function pageSuivante() {
        if (num > pdf.numPages) { info.textContent = pdf.numPages + " page(s)"; return; }
        pdf.getPage(num).then(function (page) {
          var base = page.getViewport({ scale: 1 });
          var vue = page.getViewport({ scale: (largeur / base.width) * ratio });
          var canvas = document.createElement("canvas");
          canvas.width = Math.floor(vue.width);
          canvas.height = Math.floor(vue.height);
          conteneur.appendChild(canvas);
          return page.render({ canvasContext: canvas.getContext("2d"), viewport: vue }).promise;
        }).then(function () {
          if (num === 1) msg("ok");
          info.textContent = "Page " + num + " / " + pdf.numPages;
          num++;
          pageSuivante();
        }).catch(function () { msg("erreur"); });
      }
      pageSuivante();
    }).catch(function () { msg("erreur"); });
  } catch (e) {
    msg("erreur");
  }
})();
</script>
</body>
</html>`;

/** Télécharge un fichier et le renvoie en base64 (sans le préfixe data:...). */
const telechargerEnBase64 = async (url) => {
  const res = await fetch(url, { headers: { Accept: "application/pdf,*/*" } });
  if (!res.ok) throw new Error("HTTP " + res.status);
  const blob = await res.blob();
  const dataUrl = await new Promise((ok, ko) => {
    const lecteur = new FileReader();
    lecteur.onloadend = () => ok(String(lecteur.result || ""));
    lecteur.onerror = ko;
    lecteur.readAsDataURL(blob);
  });
  const b64 = dataUrl.indexOf(",") >= 0 ? dataUrl.split(",")[1] : "";
  if (!b64) throw new Error("Fichier vide");
  return b64;
};

// Android + Google Viewer : la page reste parfois blanche -> on le détecte pour recharger
const SCRIPT_PAGE_VIDE = `
  setTimeout(function () {
    var corps = document.body;
    var taille = corps ? (corps.innerText || "").length + corps.getElementsByTagName("*").length : 0;
    window.ReactNativeWebView.postMessage(taille < 5 ? "vide" : "ok");
  }, 2500);
  true;
`;

/* ════════════════════════════════════════════════════════════
   3. CARTE DOCUMENT
   ════════════════════════════════════════════════════════════ */

function CarteArchive({ item, onOuvrir, onAccuser, envoiEnCours }) {
  const [miniatureErreur, setMiniatureErreur] = useState(false);
  const type = typeDocument(item);
  const s = styleType(type);
  const ext = extensionDe(item);
  const enAttente = enAttenteAccuse(item);
  // ✅ Document verrouillé : aucune miniature (elle dévoilerait le contenu)
  const afficherMiniature = !enAttente && type === "image" && !!item.document_url && !miniatureErreur;

  return (
    <TouchableOpacity
      style={[styles.card, enAttente && styles.cardEnAttente]}
      activeOpacity={0.8}
      onPress={onOuvrir}
    >
      <View style={styles.cardLigne}>
        {/* Aperçu : miniature pour une image, icône pour le reste */}
        {enAttente ? (
          <View style={[styles.iconFichier, styles.iconVerrou]}>
            <Ionicons name="lock-closed" size={20} color={COLORS.orange} />
            <Text style={[styles.extension, { color: COLORS.orange }]}>{(ext || "DOC").toUpperCase()}</Text>
          </View>
        ) : afficherMiniature ? (
          <Image
            source={{ uri: item.document_url }}
            style={styles.miniature}
            resizeMode="cover"
            onError={() => setMiniatureErreur(true)}
          />
        ) : (
          <View style={[styles.iconFichier, { backgroundColor: s.fond }]}>
            <Ionicons name={s.icone} size={22} color={s.couleur} />
            <Text style={[styles.extension, { color: s.couleur }]}>{(ext || "DOC").toUpperCase()}</Text>
          </View>
        )}

        {/* Infos */}
        <View style={styles.flex1}>
          <Text style={styles.titre} numberOfLines={1}>
            {item.titre || nomFichier(item.document)}
          </Text>

          {!!item.mandat_intitule && (
            <Text style={styles.mandat} numberOfLines={1}>
              Mandat : {item.mandat_intitule}
            </Text>
          )}

          {!!item.description && (
            <Text style={styles.description} numberOfLines={2}>
              {item.description}
            </Text>
          )}

          <Text style={styles.fichier} numberOfLines={1}>
            {enAttente ? "Accusez réception pour ouvrir le document" : nomFichier(item.document)}
          </Text>

          <Text style={styles.date}>
            {formaterDate(item.date)}
            {(item.saisi_par_nom || item.saisir_par) ? ` • par ${item.saisi_par_nom || item.saisir_par}` : ""}
          </Text>
        </View>

        {/* Ouvrir (cadenas tant que la réception n'est pas confirmée) */}
        <View style={[styles.boutonOuvrir, enAttente && styles.boutonVerrou]}>
          <Ionicons name={enAttente ? "lock-closed-outline" : "eye-outline"} size={16} color={enAttente ? COLORS.orange : COLORS.blue} />
        </View>
      </View>

      {/* ✅ Accusé de réception */}
      <View style={styles.accuseLigne}>
        {enAttente ? (
          <>
            <View style={[styles.badgeAccuse, styles.badgeAttente]}>
              <Ionicons name="time-outline" size={12} color={COLORS.orange} />
              <Text style={[styles.badgeAccuseTexte, { color: COLORS.orange }]}>Accusé de réception : En attente</Text>
            </View>
            <TouchableOpacity
              style={[styles.boutonAccuser, envoiEnCours && styles.boutonDesactive]}
              activeOpacity={0.8}
              onPress={onAccuser}
              disabled={envoiEnCours}
            >
              {envoiEnCours ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <>
                  <Ionicons name="checkmark-done" size={14} color={COLORS.white} />
                  <Text style={styles.boutonAccuserTexte}>Accuser réception</Text>
                </>
              )}
            </TouchableOpacity>
          </>
        ) : (
          <View style={[styles.badgeAccuse, styles.badgeRecu]}>
            <Ionicons name="checkmark-done" size={12} color={COLORS.green} />
            <Text style={[styles.badgeAccuseTexte, { color: COLORS.green }]}>Réception confirmée</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

/* ════════════════════════════════════════════════════════════
   4. VISIONNEUSE INTERNE : image / PDF / autre document
   ════════════════════════════════════════════════════════════ */

function VisionneuseDocument({ document, onFermer }) {
  const [charge, setCharge] = useState(false);
  const [erreur, setErreur] = useState(false);
  const [essai, setEssai] = useState(0); // change la "key" -> recharge la WebView
  const timerRef = useRef(null);

  const visible = !!document;
  const url = document?.document_url || "";
  const type = document ? typeDocument(document) : "autre";
  const estImage = type === "image";
  const pdfAndroid = type === "pdf" && Platform.OS === "android";
  const [pdfBase64, setPdfBase64] = useState(null);

  // Remise à zéro à chaque nouveau document
  useEffect(() => {
    setCharge(false);
    setErreur(false);
    setEssai(0);
  }, [url]);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  // ✅ Android : l'application télécharge le PDF elle-même, puis PDF.js l'affiche
  useEffect(() => {
    setPdfBase64(null);
    if (!pdfAndroid || !url) return;
    let annule = false;
    telechargerEnBase64(url)
      .then((b64) => { if (!annule) setPdfBase64(b64); })
      .catch((e) => {
        console.log("Erreur téléchargement PDF :", e);
        if (!annule) setErreur(true);
      });
    return () => { annule = true; };
  }, [url, pdfAndroid, essai]);

  // Ce que la WebView doit afficher
  const source = useMemo(() => {
    if (!url) return null;
    if (estImage) return { html: htmlImage(url), baseUrl: "" };
    // iOS lit les PDF en natif
    if (type === "pdf" && Platform.OS === "ios") return { uri: url };
    // ✅ Android : PDF.js (en attendant la fin du téléchargement, rien n'est affiché)
    if (pdfAndroid) return pdfBase64 ? { html: htmlPdf(pdfBase64), baseUrl: "" } : null;
    // Documents Office : Google Viewer
    return { uri: visionneuseGoogle(url) };
  }, [url, type, estImage, pdfAndroid, pdfBase64]);

  // Image et PDF (Android) : on attend le message « ok » de la page avant de retirer le chargement
  const attendMessage = estImage || pdfAndroid;

  const viaGoogle = !!source?.uri && source.uri.startsWith("https://docs.google.com/");

  const recharger = () => {
    setErreur(false);
    setCharge(false);
    setEssai((e) => e + 1);
  };

  const ouvrirExterieur = () => {
    if (url) Linking.openURL(url).catch(() => Alert.alert("Document", "Impossible d'ouvrir ce document."));
  };

  // Messages envoyés par la page (image chargée / erreur / page blanche)
  const surMessage = (e) => {
    const message = e.nativeEvent.data;
    if (message === "ok") {
      setCharge(true);
    } else if (message === "erreur") {
      setErreur(true);
    } else if (message === "vide") {
      if (essai + 1 < ESSAIS_MAX) {
        timerRef.current = setTimeout(recharger, 300);
      } else {
        setErreur(true);
      }
    }
  };

  if (!visible) return null;

  const fondContenu = estImage ? COLORS.sombre : COLORS.white;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onFermer}>
      <SafeAreaView style={styles.visionneuse}>
        {/* Barre haut */}
        <View style={styles.visionneuseHeader}>
          <TouchableOpacity style={styles.visionneuseBouton} onPress={onFermer}>
            <Ionicons name="arrow-back" size={22} color={COLORS.white} />
          </TouchableOpacity>

          <View style={styles.visionneuseTitreWrap}>
            <Text style={styles.visionneuseTitre} numberOfLines={1}>
              {document.titre || nomFichier(document.document)}
            </Text>
            <Text style={styles.visionneuseSousTitre} numberOfLines={1}>
              {nomFichier(document.document)}
            </Text>
          </View>

          <TouchableOpacity style={styles.visionneuseBouton} onPress={recharger}>
            <Ionicons name="refresh" size={19} color={COLORS.white} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.visionneuseBouton} onPress={ouvrirExterieur}>
            <Ionicons name="open-outline" size={19} color={COLORS.white} />
          </TouchableOpacity>
        </View>

        {/* Contenu */}
        <View style={[styles.visionneuseContenu, { backgroundColor: fondContenu }]}>
          {erreur ? (
            <View style={styles.visionneuseErreur}>
              <Ionicons
                name={estImage ? "image-outline" : "document-text-outline"}
                size={40}
                color={COLORS.grey}
              />
              <Text style={[styles.visionneuseErreurTitre, estImage && { color: COLORS.white }]}>
                Impossible d'afficher {estImage ? "l'image" : "le document"}
              </Text>
              <Text style={styles.visionneuseErreurText}>Vérifiez votre connexion puis réessayez.</Text>
              <View style={styles.erreurBoutons}>
                <TouchableOpacity style={styles.boutonReessayer} activeOpacity={0.8} onPress={recharger}>
                  <Text style={styles.boutonReessayerText}>Réessayer</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.boutonExterieur} activeOpacity={0.8} onPress={ouvrirExterieur}>
                  <Text style={styles.boutonExterieurText}>Ouvrir à l'extérieur</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <>
              {!!source && (
              <WebView
                key={`${url}-${essai}`}
                source={source}
                style={[styles.webview, { backgroundColor: fondContenu }]}
                originWhitelist={["*"]}
                javaScriptEnabled
                domStorageEnabled
                scalesPageToFit
                setSupportMultipleWindows={false}
                injectedJavaScript={viaGoogle && Platform.OS === "android" ? SCRIPT_PAGE_VIDE : undefined}
                onMessage={surMessage}
                onLoadEnd={() => {
                  // Pour une image ou un PDF (Android), on attend le message "ok" de la page
                  if (!attendMessage) setCharge(true);
                }}
                onError={() => setErreur(true)}
                onHttpError={(e) => {
                  if (e.nativeEvent.statusCode >= 400) setErreur(true);
                }}
              />
              )}

              {!charge && (
                <View style={[styles.visionneuseChargement, { backgroundColor: fondContenu }]}>
                  <ActivityIndicator color={estImage ? COLORS.white : COLORS.navy} size="large" />
                  <Text style={styles.visionneuseChargementText}>
                    {estImage
                      ? "Chargement de l'image..."
                      : pdfAndroid && !pdfBase64
                        ? "Téléchargement du document..."
                        : "Chargement du document..."}
                  </Text>
                </View>
              )}
            </>
          )}
        </View>

        {estImage && charge && !erreur && (
          <View style={styles.aideZoom}>
            <Ionicons name="expand-outline" size={12} color={COLORS.grey} />
            <Text style={styles.aideZoomTexte}>Pincez pour zoomer</Text>
          </View>
        )}
      </SafeAreaView>
    </Modal>
  );
}

/* ════════════════════════════════════════════════════════════
   5. STYLES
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
    marginBottom: 8
  },
  rechercheInput: { flex: 1, fontSize: 12, color: COLORS.navy, padding: 0 },

  total: { color: COLORS.grey, fontSize: 11, fontWeight: "700", marginBottom: 8 },

  bandeauAttente: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#FFF4E5",
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#FAD7A8"
  },
  bandeauAttenteTexte: { color: COLORS.orange, fontSize: 11, fontWeight: "800", flex: 1 },

  card: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border
  },
  cardEnAttente: { borderColor: "#FAD7A8", borderLeftWidth: 4, borderLeftColor: COLORS.orange },
  cardLigne: { flexDirection: "row", alignItems: "center", gap: 10 },
  iconFichier: {
    width: 52,
    height: 56,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    gap: 2
  },
  miniature: { width: 52, height: 56, borderRadius: 10, backgroundColor: COLORS.light },
  iconVerrou: { backgroundColor: "#FFF4E5" },
  extension: { fontSize: 9, fontWeight: "900" },
  titre: { fontSize: 13, fontWeight: "800", color: COLORS.navy },
  mandat: { color: COLORS.blue, fontSize: 11, fontWeight: "700", marginTop: 2 },
  description: { color: COLORS.grey, fontSize: 11, lineHeight: 15, marginTop: 2 },
  fichier: { color: COLORS.grey, fontSize: 10, marginTop: 4 },
  date: { color: COLORS.grey, fontSize: 10, marginTop: 1 },

  boutonOuvrir: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#EAF2FF",
    alignItems: "center",
    justifyContent: "center"
  },
  boutonVerrou: { backgroundColor: "#FFF4E5" },

  // ─── Accusé de réception ───
  accuseLigne: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border
  },
  badgeAccuse: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 4
  },
  badgeAttente: { backgroundColor: "#FFF4E5" },
  badgeRecu: { backgroundColor: "#E8F5E9" },
  badgeAccuseTexte: { fontSize: 10, fontWeight: "800" },
  boutonAccuser: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: COLORS.green,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
    minWidth: 130,
    minHeight: 32
  },
  boutonAccuserTexte: { color: COLORS.white, fontSize: 11, fontWeight: "800" },
  boutonDesactive: { opacity: 0.6 },

  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    marginTop: 8
  },
  emptyTitle: { color: COLORS.navy, fontSize: 13, fontWeight: "800", marginTop: 10 },
  emptyText: { color: COLORS.grey, fontSize: 11, marginTop: 3, textAlign: "center" },

  // ─── Visionneuse interne ───
  visionneuse: { flex: 1, backgroundColor: COLORS.navy },
  visionneuseHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    backgroundColor: COLORS.navy
  },
  visionneuseBouton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.15)"
  },
  visionneuseTitreWrap: { flex: 1 },
  visionneuseTitre: { color: COLORS.white, fontSize: 14, fontWeight: "800" },
  visionneuseSousTitre: { color: "#B8C4DC", fontSize: 11, marginTop: 1 },
  visionneuseContenu: { flex: 1 },
  webview: { flex: 1 },
  visionneuseChargement: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    gap: 10
  },
  visionneuseChargementText: { color: COLORS.grey, fontSize: 12 },
  visionneuseErreur: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 8
  },
  visionneuseErreurTitre: { color: COLORS.navy, fontSize: 14, fontWeight: "800", textAlign: "center" },
  visionneuseErreurText: { color: COLORS.grey, fontSize: 12, textAlign: "center" },
  erreurBoutons: { flexDirection: "row", gap: 8, marginTop: 8 },
  boutonReessayer: {
    backgroundColor: COLORS.navy,
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 9
  },
  boutonReessayerText: { color: COLORS.white, fontSize: 12, fontWeight: "800" },
  boutonExterieur: {
    borderWidth: 1,
    borderColor: COLORS.grey,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 9
  },
  boutonExterieurText: { color: COLORS.grey, fontSize: 12, fontWeight: "800" },

  aideZoom: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: 8,
    backgroundColor: COLORS.sombre
  },
  aideZoomTexte: { color: COLORS.grey, fontSize: 11 }
});