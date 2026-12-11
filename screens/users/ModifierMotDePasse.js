import React, {
  useState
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
import { Ionicons } from "@expo/vector-icons";
import { useGlobalUser } from "../../config/global-user";
import { desactiverBiometrie } from "../../config/biometrie";

const COLORS = {
  skyTop: "#0F7FD8",
  skyBottom: "#2A9DF0",
  navy: "#0A2A5E",
  blue: "#0B5ED7",
  gold: "#D9A441",
  grey: "#8A94A6",
  light: "#F2F4F7",
  border: "#E1E6EE",
  white: "#FFFFFF",
  danger: "#E53935"
};

const API_MODIFIER_MDP = "https://sidney-espace.sidneyespace.com/api/modifier-mot-de-passe.php";

export default function ModifierMotDePasse({ navigation }) {
  const { user } = useGlobalUser();
  const insets = useSafeAreaInsets();

  const [nouveauMdp, setNouveauMdp] = useState("");
  const [confirmerMdp, setConfirmerMdp] = useState("");
  const [afficherMdp, setAfficherMdp] = useState(false);
  const [afficherConfirmer, setAfficherConfirmer] = useState(false);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState("");

  const modifierMotDePasse = async () => {
    if (chargement) return;

    if (nouveauMdp.length < 6) {
      setErreur("Le nouveau mot de passe doit contenir au moins 6 caractères.");
      return;
    }
    if (nouveauMdp !== confirmerMdp) {
      setErreur("Les deux mots de passe ne correspondent pas.");
      return;
    }

    const matricule = user?.matricule || user?.numero || "";
    if (!matricule) {
      setErreur("Session expirée. Reconnecte-toi.");
      return;
    }

    setErreur("");
    setChargement(true);

    try {
      let reponse;
      try {
        reponse = await fetch(API_MODIFIER_MDP, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            matricule: matricule,
            mdp: nouveauMdp // envoyé tel quel, sans trim
          })
        });
      } catch (e) {
        setErreur("Connexion impossible. Vérifiez votre connexion internet.");
        return;
      }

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
        setErreur(data.message || "Modification impossible.");
        return;
      }

      // ─── IMPORTANT : le mot de passe a changé ───
      // On efface l'ancien mot de passe enregistré pour la biométrie,
      // sinon l'empreinte continuerait d'essayer avec l'ancien mdp
      await desactiverBiometrie();

      Alert.alert(
        "Mot de passe modifié",
        "Ton mot de passe a été changé.\nLa connexion par empreinte / visage a été désactivée. Tu pourras la réactiver à ta prochaine connexion.",
        [
          {
            text: "OK",
            onPress: () => navigation.goBack()
          }
        ]
      );
    } catch (e) {
      console.log("Erreur modification mdp :", e);
      setErreur("Une erreur est survenue. Réessayez.");
    } finally {
      setChargement(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <StatusBar barStyle="light-content" backgroundColor={COLORS.skyTop} />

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
        <Text style={styles.topTitle}>Modifier mot de passe</Text>
      </LinearGradient>

      {/* ───── FEUILLE BLANCHE ───── */}
      <View style={styles.sheet}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.content,
            { paddingBottom: insets.bottom + 24 }
          ]}
        >
          <Text style={styles.title}>Nouveau mot de passe</Text>
          <Text style={styles.subtitle}>
            Choisis un mot de passe d'au moins 6 caractères
          </Text>

          {/* Nouveau mot de passe */}
          <Text style={styles.label}>Nouveau mot de passe</Text>
          <View style={styles.inputBox}>
            <Ionicons name="lock-closed-outline" size={20} color={COLORS.grey} />
            <TextInput
              style={styles.input}
              placeholder="Nouveau mot de passe"
              placeholderTextColor="#B5BCC9"
              secureTextEntry={!afficherMdp}
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={100}
              value={nouveauMdp}
              onChangeText={setNouveauMdp}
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

          {/* Confirmer */}
          <Text style={styles.label}>Confirmer le mot de passe</Text>
          <View style={styles.inputBox}>
            <Ionicons name="lock-closed-outline" size={20} color={COLORS.grey} />
            <TextInput
              style={styles.input}
              placeholder="Confirme ton mot de passe"
              placeholderTextColor="#B5BCC9"
              secureTextEntry={!afficherConfirmer}
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={100}
              value={confirmerMdp}
              onChangeText={setConfirmerMdp}
              onSubmitEditing={modifierMotDePasse}
              returnKeyType="go"
            />
            <TouchableOpacity
              onPress={() => setAfficherConfirmer(!afficherConfirmer)}
              hitSlop={10}
            >
              <Ionicons
                name={afficherConfirmer ? "eye-off-outline" : "eye-outline"}
                size={20}
                color={COLORS.grey}
              />
            </TouchableOpacity>
          </View>

          {/* Info biométrie */}
          <View style={styles.infoBox}>
            <Ionicons name="finger-print" size={18} color={COLORS.blue} />
            <Text style={styles.infoText}>
              Pour ta sécurité, la connexion par empreinte / visage sera désactivée après ce changement.
            </Text>
          </View>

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
            onPress={modifierMotDePasse}
            disabled={chargement}
            activeOpacity={0.85}
          >
            {chargement ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <>
                <Ionicons name="checkmark-circle-outline" size={20} color={COLORS.white} />
                <Text style={styles.btnText}>Modifier le mot de passe</Text>
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.skyBottom },

  /* En-tête */
  top: {
    paddingHorizontal: 20,
    paddingBottom: 28,
    flexDirection: "row",
    alignItems: "center",
    gap: 12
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
  topTitle: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: "800"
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
    fontSize: 22,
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
  input: {
    flex: 1,
    fontSize: 16,
    color: COLORS.navy
  },

  /* Info biométrie */
  infoBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: "#EAF4FF",
    borderRadius: 12,
    padding: 12,
    marginBottom: 14
  },
  infoText: {
    flex: 1,
    color: COLORS.navy,
    fontSize: 13,
    lineHeight: 18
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
    gap: 8,
    marginTop: 6
  },
  btnDisabled: {
    opacity: 0.7
  },
  btnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: "800"
  }
});