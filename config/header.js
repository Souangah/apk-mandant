import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { useGlobalUser } from "./global-user";

/* ═══════════════ PALETTE ═══════════════ */
const COLORS = {
  navyDeep: "#071D45",
  navy: "#0A2A5E",
  navyLight: "#0F3C85",
  blue: "#0B5ED7",
  gold: "#D9A441",
  goldSoft: "rgba(217,164,65,0.55)",
  white: "#FFFFFF",
  muted: "#AFC0DF",
  glass: "rgba(255,255,255,0.09)",
  glassBorder: "rgba(255,255,255,0.20)",
  danger: "#E53935",
};

/* ═══════════════ HELPERS ═══════════════ */
function getInitials(name = "") {
  return name
    .split(" ")
    .filter((w) => w && !w.endsWith("."))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
}

/* ═══════════════ SOUS-COMPOSANTS ═══════════════ */

function GlassButton({ icon, onPress, size = 40, badge }) {
  return (
    <TouchableOpacity
      style={[styles.glassBtn, { width: size, height: size, borderRadius: size / 2 }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Ionicons name={icon} size={size * 0.52} color={COLORS.white} />
      {badge}
    </TouchableOpacity>
  );
}

function NotifBadge({ count }) {
  if (!count) return null;
  return (
    <View style={styles.notifBadge}>
      <Text style={styles.notifText}>{count > 9 ? "9+" : count}</Text>
    </View>
  );
}

function Avatar({ initials, size = 68 }) {
  return (
    <View style={[styles.avatarRing, { borderRadius: (size + 10) / 2 }]}>
      <View
        style={[
          styles.avatar,
          { width: size, height: size, borderRadius: size / 2 },
        ]}
      >
        <Text style={[styles.avatarText, { fontSize: size * 0.32 }]}>
          {initials}
        </Text>
      </View>
    </View>
  );
}

function BrandMark() {
  return (
    <View style={styles.brandWrap}>
      <View style={styles.logoIcon}>
        <Text style={styles.logoLetter}>S</Text>
      </View>
      <View>
        <Text style={styles.logoTitle}>SIDNEY</Text>
        <Text style={styles.logoSub}>ESPACE</Text>
      </View>
    </View>
  );
}

/* ═══════════════ COMPOSANT PRINCIPAL ═══════════════ */

export default function Header({
  variant = "page", // "home" | "page"

  // page
  title,
  subtitle,
  showBack = false,
  onBackPress,
  rightIcon,
  onRightPress,

  // home
  greeting,
  name,
  role,
  badgeLabel,
  notifCount = 0,
  onNotifPress,
}) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { user } = useGlobalUser();

  const isHome = variant === "home";
  const displayName = name || user?.nom_prenom || "Mandant";

  const handleBack = () => {
    if (onBackPress) return onBackPress();
    if (navigation.canGoBack()) navigation.goBack();
  };

  return (
    <LinearGradient
      colors={[COLORS.navyDeep, COLORS.navy, COLORS.navyLight]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        styles.container,
        isHome ? styles.containerHome : styles.containerPage,
        { paddingTop: insets.top + 10 },
      ]}
    >
      <StatusBar barStyle="light-content" backgroundColor={COLORS.navyDeep} />

      {/* ── Décor lumineux ── */}
      <View pointerEvents="none" style={[styles.halo, styles.haloGold]} />
      <View pointerEvents="none" style={[styles.halo, styles.haloBlue]} />

      {isHome ? (
        <>
          {/* ── Barre supérieure : marque + notifications ── */}
          <View style={styles.topRow}>
            <BrandMark />
            <GlassButton
              icon="notifications-outline"
              onPress={onNotifPress}
              badge={<NotifBadge count={notifCount} />}
            />
          </View>

          {/* ── Bloc identité ── */}
          <View style={styles.profileRow}>
            <Avatar initials={getInitials(displayName)} />

            <View style={styles.identity}>
              {greeting ? <Text style={styles.greeting}>{greeting}</Text> : null}
              <Text style={styles.name} numberOfLines={1}>
                {displayName}
              </Text>
              <Text style={styles.role}>{role || "Mandant"}</Text>

              <View style={styles.vipBadge}>
                <Ionicons name="star" size={11} color={COLORS.navyDeep} />
                <Text style={styles.vipText}>{badgeLabel || "Client VIP"}</Text>
              </View>
            </View>
          </View>

          <View pointerEvents="none" style={styles.goldCurve} />
        </>
      ) : (
        /* ── Variante PAGE ── */
        <View style={styles.pageRow}>
          <View style={styles.sideSpace}>
            {showBack ? (
              <GlassButton icon="chevron-back" onPress={handleBack} />
            ) : null}
          </View>

          <View style={styles.titleWrap}>
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
            {subtitle ? (
              <Text style={styles.subtitle} numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
            <View style={styles.goldDash} />
          </View>

          <View style={[styles.sideSpace, styles.sideRight]}>
            {rightIcon ? (
              <GlassButton icon={rightIcon} onPress={onRightPress} size={40} />
            ) : null}
          </View>
        </View>
      )}
    </LinearGradient>
  );
}

/* ═══════════════ STYLES ═══════════════ */
const styles = StyleSheet.create({
  /* Conteneurs */
  container: {
    paddingHorizontal: 18,
    overflow: "hidden",
  },
  containerPage: {
    paddingBottom: 28,
  },
  containerHome: {
    paddingBottom: 28,
    borderBottomLeftRadius: 42,
    borderBottomRightRadius: 42,
    ...Platform.select({
      android: { elevation: 12 },
      ios: {
        shadowColor: "#04122E",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.35,
        shadowRadius: 14,
      },
    }),
  },

  /* Décor : halos lumineux */
  halo: {
    position: "absolute",
    borderRadius: 999,
    opacity: 0.35,
  },
  haloGold: {
    width: 220,
    height: 220,
    top: -90,
    right: -70,
    backgroundColor: COLORS.goldSoft,
  },
  haloBlue: {
    width: 180,
    height: 180,
    bottom: -80,
    left: -60,
    backgroundColor: "rgba(11,94,215,0.35)",
  },
  goldCurve: {
    ...StyleSheet.absoluteFillObject,
    borderBottomLeftRadius: 42,
    borderBottomRightRadius: 42,
    borderBottomWidth: 2,
    borderColor: "rgba(217,164,65,0.6)",
  },

  /* Boutons verre */
  glassBtn: {
    backgroundColor: COLORS.glass,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  sideSpace: {
    width: 40,
    height: 40,
  },
  sideRight: {
    alignItems: "flex-end",
  },

  /* Variante PAGE */
  pageRow: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 44,
  },
  titleWrap: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 8,
  },
  title: {
    color: COLORS.white,
    fontSize: 19,
    fontWeight: "800",
    letterSpacing: 0.3,
  },
  subtitle: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 2,
  },
  goldDash: {
    width: 26,
    height: 3,
    borderRadius: 2,
    backgroundColor: COLORS.gold,
    marginTop: 6,
  },

  /* Variante HOME — barre supérieure */
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 18,
  },
  brandWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  logoIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  logoLetter: {
    color: COLORS.navyDeep,
    fontSize: 18,
    fontWeight: "900",
  },
  logoTitle: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: 1.5,
    lineHeight: 16,
  },
  logoSub: {
    color: COLORS.gold,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 3,
    lineHeight: 12,
  },

  /* Variante HOME — identité */
  profileRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatarRing: {
    padding: 3,
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  avatar: {
    backgroundColor: COLORS.blue,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: COLORS.white,
    fontWeight: "800",
  },
  identity: {
    flex: 1,
    marginLeft: 14,
  },
  greeting: {
    color: COLORS.muted,
    fontSize: 12,
    marginBottom: 2,
  },
  name: {
    color: COLORS.white,
    fontSize: 19,
    fontWeight: "800",
    letterSpacing: 0.2,
  },
  role: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 2,
  },
  vipBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: COLORS.gold,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.35)",
  },
  vipText: {
    color: COLORS.navyDeep,
    fontSize: 12,
    fontWeight: "800",
  },

  /* Notifications */
  notifBadge: {
    position: "absolute",
    top: -3,
    right: -3,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: COLORS.danger,
    borderWidth: 2,
    borderColor: COLORS.navyDeep,
    alignItems: "center",
    justifyContent: "center",
  },
  notifText: {
    color: COLORS.white,
    fontSize: 9,
    fontWeight: "800",
  },
});