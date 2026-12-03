import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Platform
} from "react-native";
import {
  createBottomTabNavigator
} from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import Accueil from "../screens/menu/accueil";
import Patrimoine from "../screens/menu/patrimoine";
import Revenus from "../screens/menu/revenu";
import Travaux from "../screens/menu/travaux";
import Compte from "../screens/menu/compte";

const Tab = createBottomTabNavigator();

const COLORS = {
  navy: "#0A2A5E",
  blue: "#0B5ED7",
  gold: "#D9A441",
  grey: "#8A94A6",
  white: "#FFFFFF",
  lightGrey: "#F2F4F7",
  danger: "#E53935"
};

/**
 * Configuration centralisée des onglets (comme sur la maquette).
 * Pour ajouter / modifier un onglet : on change uniquement ce tableau.
 */
const TABS = [
  {
    name: "Accueil",
    label: "Accueil",
    component: Accueil,
    icon: "home",
    iconOutline: "home-outline"
  },
  {
    name: "Patrimoine",
    label: "Patrimoine",
    component: Patrimoine,
    icon: "business",
    iconOutline: "business-outline"
  },
  {
    name: "Revenus",
    label: "Revenus",
    component: Revenus,
    icon: "cash",
    iconOutline: "cash-outline"
  },
  {
    name: "Travaux",
    label: "Travaux",
    component: Travaux,
    icon: "construct",
    iconOutline: "construct-outline",
    badge: 2
  },
  {
    name: "Compte",
    label: "Compte",
    component: Compte,
    icon: "person",
    iconOutline: "person-outline"
  }
];

function TabItem({
  focused,
  icon,
  iconOutline,
  label,
  badge
}) {
  return (
    <View
      style={styles.tabItem}
    >
      <View
        style={styles.iconWrap}
      >
        <Ionicons
          name={focused ? icon : iconOutline}
          size={24}
          color={focused ? COLORS.blue : COLORS.grey}
        />
        {badge ? (
          <View
            style={styles.badge}
          >
            <Text
              style={styles.badgeText}
            >
              {badge}
            </Text>
          </View>
        ) : null}
      </View>

      <Text
        style={[
          styles.label,
          {
            color: focused ? COLORS.navy : COLORS.grey,
            fontWeight: focused ? "800" : "600"
          }
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

export default function BottomTab() {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, 8);

  return (
    <Tab.Navigator
      initialRouteName="Accueil"
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarHideOnKeyboard: true,
        tabBarStyle: [
          styles.tabBar,
          {
            height: 62 + bottomInset,
            paddingBottom: bottomInset
          }
        ]
      }}
    >
      {TABS.map((tab) => (
        <Tab.Screen
          key={tab.name}
          name={tab.name}
          component={tab.component}
          options={{
            tabBarIcon: ({ focused }) => (
              <TabItem
                focused={focused}
                icon={tab.icon}
                iconOutline={tab.iconOutline}
                label={tab.label}
                badge={tab.badge}
              />
            )
          }}
        />
      ))}
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    paddingTop: 6,
    paddingHorizontal: 4,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: "#E6EAF0",
    ...Platform.select({
      android: { elevation: 12 },
      ios: {
        shadowColor: "#0A2A5E",
        shadowOffset: { width: 0, height: -3 },
        shadowOpacity: 0.08,
        shadowRadius: 8
      }
    })
  },
  tabItem: {
    width: 72,
    height: 56,
    alignItems: "center",
    justifyContent: "center"
  },
  iconWrap: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
    height: 26
  },
  label: {
    fontSize: 11,
    marginTop: 4
  },
  badge: {
    position: "absolute",
    top: -6,
    right: -12,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: COLORS.danger,
    borderWidth: 1.5,
    borderColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center"
  },
  badgeText: {
    color: COLORS.white,
    fontSize: 9,
    fontWeight: "800"
  }
});