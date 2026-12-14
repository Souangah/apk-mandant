import React, {
  useState,
  useEffect,
  useRef
} from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useGlobalUser } from "../../config/global-user";
import {
  appareilCompatible,
  biometrieEnregistree,
  biometrieActivee,
  activerBiometrie,
  connexionBiometrie
} from "../../config/biometrie";

const COLORS = {
  skyTop: "#0A2A5E",
  skyBottom: "#0A2A5E",
  navy: "#0A2A5E",
  blue: "#0B5ED7",
  gold: "#D9A441",
  grey: "#8A94A6",
  light: "#F2F4F7",
  border: "#E1E6EE",
  white: "#FFFFFF",
  danger: "#E53935"
};

const API_CONNEXION = "https://sidney-espace.sidneyespace.com/api/connexion.php";

export default function Connexion({ navigation }) {
  const { login } = useGlobalUser();
  const insets = useSafeAreaInsets();

  const [telephone, setTelephone] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [afficherMdp, setAfficherMdp] = useState(false);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState("");
  const [peutBiometrie, setPeutBiometrie] = useState(false);

  // Pour ne pas ouvrir le popup 2 fois (StrictMode / double render)
  const biometrieAutoDejaLancee = useRef(false);
  // Si l'utilisateur commence à taper, on annule le popup auto
  // pour ne pas lui fermer le clavier
  const utilisateurATape = useRef(false);

  // ─── Connexion vers l'API : utilisée par mdp ET par biométrie ───
  const seConnecter = async (telParam, mdpParam) => {
    if (chargement) return;

    const telUtilise = telParam !== undefined ? telParam : telephone;
    const mdpUtilise = mdpParam !== undefined ? mdpParam : motDePasse;

    const telNettoye = String(telUtilise || "").replace(/[^0-9]/g, "");

    if (telNettoye.length < 1) {
      setErreur("Entrez un numéro de téléphone valide.");
      return;
    }
    if (String(mdpUtilise || "").length < 1) {
      setErreur("Entrez votre mot de passe.");
      return;
    }

    setErreur("");
    setChargement(true);

    try {
      let reponse;
      try {
        reponse = await fetch(API_CONNEXION, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            telephone: telNettoye,
            mdp: mdpUtilise // envoyé tel quel, sans trim
          })
        });
      } catch (e) {
        // Vrai problème réseau
        setErreur("Connexion impossible. Vérifiez votre connexion internet.");
        return;
      }

      // On lit d'abord le texte : si le serveur renvoie autre chose que du JSON,
      // on le voit dans la console au lieu d'un faux "pas d'internet"
      const texte = await reponse.text();
      let data;
      try {
        data = JSON.parse(texte);
      } catch (e) {
        console.log("Réponse serveur non JSON :", reponse.status, texte.slice(0, 300));
        setErreur("Réponse invalide du serveur. Réessayez plus tard.");
        return;
      }

      if (!data.success) {
        setErreur(data.message || "Connexion impossible.");
        return;
      }

      // Sauvegarde du mandant connecté pour Accueil / Compte / Patrimoine
      await login(data.mandant);

      // ─── Proposer d'activer la biométrie (seulement si connexion par mdp) ───
      // Si on vient déjà de la biométrie, on ne redemande pas
      const vientDeBiometrie = telParam !== undefined;
      if (!vientDeBiometrie) {
        const compatible = await appareilCompatible();
        const enregistree = await biometrieEnregistree();
        const activee = await biometrieActivee();
        if (compatible && enregistree && !activee) {
          Alert.alert(
            "Connexion par empreinte",
            "Veux-tu activer la connexion par empreinte / visage pour la prochaine fois ?",
            [
              { text: "Non" },
              {
                text: "Oui, activer",
                onPress: async () => {
                  await activerBiometrie(telNettoye, mdpUtilise);
                  setPeutBiometrie(true);
                }
              }
            ]
          );
        }
      }

      navigation.replace("BottomTab");
    } catch (e) {
      console.log("Erreur connexion :", e);
      setErreur("Une erreur est survenue. Réessayez.");
    } finally {
      setChargement(false);
    }
  };

// ─── Connexion par empreinte / visage ───
const seConnecterBiometrie = async () => {
  if (chargement) return;
  const res = await connexionBiometrie();
  if (!res.success) {
    // Si l'utilisateur annule, on ne bloque pas : il tape son mdp
    if (res.message !== "Authentification annulée.") {
      setErreur(res.message);
    }
    return;
  }

  // On ne remplit PLUS les champs visuellement,
  // on appelle directement l'API avec les identifiants récupérés.
  // Comme ça le mot de passe ne s'affiche jamais.
  setAfficherMdp(false);
  seConnecter(res.telephone, res.mdp);
};

  // ─── AU OUVERTURE DE L'ÉCRAN : ouvrir le popup empreinte automatiquement ───
  // MAIS seulement si l'utilisateur n'a pas commencé à taper,
  // sinon le popup lui ferme le clavier
  useEffect(() => {
    const verifierEtLancerBiometrie = async () => {
      if (biometrieAutoDejaLancee.current) return;
      biometrieAutoDejaLancee.current = true;

      const compatible = await appareilCompatible();
      const enregistree = await biometrieEnregistree();
      const activee = await biometrieActivee();
      const peut = compatible && enregistree && activee;
      setPeutBiometrie(peut);

      if (!peut) return;

      // Petit délai pour laisser l'écran s'afficher avant le popup système
      setTimeout(() => {
        // L'utilisateur a déjà commencé à taper -> on n'ouvre pas le popup
        if (utilisateurATape.current) return;
        seConnecterBiometrie();
      }, 600);
    };
    verifierEtLancerBiometrie();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? insets.top : 0}
    >
      <StatusBar barStyle="light-content" backgroundColor={COLORS.navy} />

      {/* ───── EN-TÊTE ───── */}
      <LinearGradient
        colors={[COLORS.skyTop, COLORS.skyBottom]}
        style={[styles.top, { paddingTop: insets.top + 12 }]}
      >
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={22} color={COLORS.white} />
        </TouchableOpacity>

        <View style={styles.brand}>
          <MaterialCommunityIcons name="home-roof" size={52} color={COLORS.gold} />
          <Text style={styles.brandName}>SIDNEY ESPACE</Text>
          <Text style={styles.brandSlogan}>Espace Mandant</Text>
        </View>
      </LinearGradient>

      {/* ───── FEUILLE BLANCHE ───── */}
      <View style={styles.sheet}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="none"
          contentContainerStyle={[
            styles.content,
            { paddingBottom: insets.bottom + 24 }
          ]}
        >
          <Text style={styles.title}>Connexion</Text>
          <Text style={styles.subtitle}>
            Connectez-vous pour suivre votre patrimoine
          </Text>

          {/* Téléphone */}
          <Text style={styles.label}>Numéro de téléphone</Text>
          <View style={styles.inputBox}>
            <Ionicons name="call-outline" size={20} color={COLORS.grey} />
            <Text style={styles.prefix}>+225</Text>
            <TextInput
              style={styles.input}
              placeholder="07 00 00 00 00"
              placeholderTextColor="#B5BCC9"
              keyboardType="phone-pad"
              maxLength={10}
              blurOnSubmit={false}
              returnKeyType="next"
              value={telephone}
              onChangeText={(t) => {
                utilisateurATape.current = true;
                setTelephone(t.replace(/[^0-9]/g, ""));
              }}
            />
          </View>

          {/* Mot de passe */}
          <Text style={styles.label}>Mot de passe</Text>
          <View style={styles.inputBox}>
            <Ionicons name="lock-closed-outline" size={20} color={COLORS.grey} />
            <TextInput
              style={styles.input}
              placeholder="Votre mot de passe"
              placeholderTextColor="#B5BCC9"
              secureTextEntry={!afficherMdp}
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={100}
              blurOnSubmit={false}
              value={motDePasse}
              onChangeText={(t) => {
                utilisateurATape.current = true;
                setMotDePasse(t);
              }}
              onSubmitEditing={() => seConnecter()}
              returnKeyType="go"
            />
            <TouchableOpacity
              onPress={() => setAfficherMdp(!afficherMdp)}
              hitSlop={10}
            >
              <Ionicons
                name={afficherMdp ? "eye-off-outline" : "eye-outline"}
                size={20}
                color={COLORS.grey}
              />
            </TouchableOpacity>
          </View>

          {/* Mot de passe oublié */}
          <TouchableOpacity
            style={styles.forgot}
            onPress={() => navigation.navigate("MotDePasseOublie")}
          >
            <Text style={styles.forgotText}>Mot de passe oublié ?</Text>
          </TouchableOpacity>

          {/* Message d'erreur */}
          {erreur ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={18} color={COLORS.danger} />
              <Text style={styles.errorText}>{erreur}</Text>
            </View>
          ) : null}

          {/* Bouton */}
          <TouchableOpacity
            style={[styles.btn, chargement && styles.btnDisabled]}
            onPress={() => seConnecter()}
            disabled={chargement}
            activeOpacity={0.85}
          >
            {chargement ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <>
                <Ionicons name="log-in-outline" size={20} color={COLORS.white} />
                <Text style={styles.btnText}>Se connecter</Text>
              </>
            )}
          </TouchableOpacity>

          {/* ── Bouton empreinte / visage : visible seulement si activé ── */}
          {peutBiometrie ? (
            <TouchableOpacity
              style={styles.btnBiometrie}
              onPress={seConnecterBiometrie}
              disabled={chargement}
              activeOpacity={0.85}
            >
              <Ionicons name="finger-print" size={22} color={COLORS.navy} />
              <Text style={styles.btnBiometrieTexte}>
                Se connecter avec empreinte / visage
              </Text>
            </TouchableOpacity>
          ) : null}

          {/* Création de compte */}
          <View style={styles.footerRow}>
            <Text style={styles.footerText}>Pas encore de compte ?</Text>
            <TouchableOpacity onPress={() => navigation.navigate("Inscription")}>
              <Text style={styles.footerLink}> Créer un compte</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.company}>SIDNEY ESPACE SARL</Text>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.navy },

  /* En-tête */
  top: {
    paddingHorizontal: 20,
    paddingBottom: 44
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
    alignItems: "center",
    justifyContent: "center"
  },
  brand: {
    alignItems: "center",
    marginTop: 4
  },
  brandName: {
    color: COLORS.white,
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: 1,
    marginTop: 4
  },
  brandSlogan: {
    color: "#E6F4FF",
    fontSize: 13,
    marginTop: 4
  },

  /* Feuille blanche */
  sheet: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -20
  },
  content: {
    padding: 24
  },
  title: {
    fontSize: 24,
    fontWeight: "900",
    color: COLORS.navy
  },
  subtitle: {
    color: COLORS.grey,
    marginTop: 4,
    marginBottom: 22
  },

  /* Champs */
  label: {
    fontWeight: "700",
    color: COLORS.navy,
    marginBottom: 8,
    marginTop: 4
  },
  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    height: 54,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.light,
    marginBottom: 14
  },
  prefix: {
    fontWeight: "700",
    color: COLORS.navy
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: COLORS.navy
  },

  /* Mot de passe oublié */
  forgot: {
    alignSelf: "flex-end",
    marginBottom: 14
  },
  forgotText: {
    color: COLORS.blue,
    fontWeight: "700"
  },

  /* Erreur */
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FDECEC",
    borderRadius: 12,
    padding: 12,
    marginBottom: 14
  },
  errorText: {
    flex: 1,
    color: COLORS.danger,
    fontSize: 13
  },

  /* Bouton */
  btn: {
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.gold,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8
  },
  btnDisabled: {
    opacity: 0.7
  },
  btnText: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: "800"
  },

  /* Bouton biométrie */
  btnBiometrie: {
    height: 54,
    borderRadius: 27,
    borderWidth: 1.5,
    borderColor: COLORS.navy,
    backgroundColor: COLORS.white,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 12
  },
  btnBiometrieTexte: {
    color: COLORS.navy,
    fontSize: 14,
    fontWeight: "800"
  },

  /* Pied */
  footerRow: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 22
  },
  footerText: {
    color: COLORS.grey
  },
  footerLink: {
    color: COLORS.blue,
    fontWeight: "700"
  },
  company: {
    textAlign: "center",
    color: COLORS.grey,
    fontSize: 12,
    marginTop: 26
  }
});