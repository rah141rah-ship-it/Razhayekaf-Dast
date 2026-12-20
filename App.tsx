import React, { useEffect, useState } from "react";
import { SafeAreaView, ScrollView, View, Text, Pressable, StyleSheet, Switch } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Speech from "expo-speech";
import { StatusBar } from "expo-status-bar";

const themes = [
  { id: "emerald", name: "زمردی سلطنتی", bg: "#071D18", panel: "#12382D", accent: "#D6B45D", text: "#F4F0E4" },
  { id: "midnight", name: "آبی نیمه‌شب", bg: "#081629", panel: "#142D4B", accent: "#AFC9E8", text: "#F2F6FC" },
  { id: "ruby", name: "یاقوتی", bg: "#260D18", panel: "#4A192A", accent: "#E5B86B", text: "#FFF1F2" },
  { id: "ivory", name: "سفید سلطنتی", bg: "#F4F0E6", panel: "#E6DDC9", accent: "#94702E", text: "#25231F" },
  { id: "cosmic", name: "بنفش کیهانی", bg: "#1A102B", panel: "#34204D", accent: "#C9B2F0", text: "#F7F1FF" },
  { id: "graphite", name: "گرافیتی", bg: "#17191B", panel: "#2B2F32", accent: "#C98C65", text: "#F2F2F0" }
];

export default function App() {
  const [themeId, setThemeId] = useState("emerald");
  const [speechOn, setSpeechOn] = useState(true);
  const [settings, setSettings] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const theme = themes.find(t => t.id === themeId) || themes[0];

  useEffect(() => {
    AsyncStorage.getItem("app-theme").then(value => {
      if (value && themes.some(t => t.id === value)) setThemeId(value);
    });
  }, []);

  const chooseTheme = async (id: string) => {
    setThemeId(id);
    await AsyncStorage.setItem("app-theme", id);
  };

  const speak = (message: string) => {
    Speech.stop();
    Speech.speak(message, { language: "fa-IR", rate: 0.82, pitch: 0.82 });
  };

  const card = (title: string, body: string) => (
    <View style={[styles.card, { backgroundColor: theme.panel }]}>
      <Text style={[styles.cardTitle, { color: theme.accent }]}>{title}</Text>
      <Text style={[styles.body, { color: theme.text }]}>{body}</Text>
    </View>
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <StatusBar style={themeId === "ivory" ? "dark" : "light"} />
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={[styles.eyebrow, { color: theme.accent }]}>PALM INSIGHT • نسخه آغازین</Text>
        <Text style={[styles.title, { color: theme.text }]}>رازهای کف دست</Text>
        <Text style={[styles.subtitle, { color: theme.text }]}>نگاهی فرهنگی و سرگرم‌کننده به نمادهای سنتی کف‌بینی</Text>

        <View style={[styles.hero, { borderColor: theme.accent }]}>
          <Text style={[styles.heroMark, { color: theme.accent }]}>✧</Text>
          <Text style={[styles.heroTitle, { color: theme.text }]}>به دنیای نشانه‌ها خوش آمدید</Text>
          <Text style={[styles.body, { color: theme.text }]}>در نسخه‌های بعدی می‌توانید تصویر کف دست را ثبت کنید، خطوط را روی تصویر بررسی و گزارش فارسی دریافت کنید.</Text>
        </View>

        {card("تحلیل آگاهانه", "کف‌بینی یک سنت فرهنگی و سرگرمی است؛ روش علمی اثبات‌شده‌ای برای شناخت شخصیت، پیش‌بینی آینده یا تشخیص بیماری نیست.")}

        <Pressable style={[styles.primary, { backgroundColor: theme.accent }]} onPress={() => setSettings(!settings)}>
          <Text style={styles.primaryText}>{settings ? "بستن تنظیمات" : "تنظیمات و انتخاب پوسته"}</Text>
        </Pressable>

        {settings && (
          <View style={[styles.card, { backgroundColor: theme.panel }]}>
            <Text style={[styles.cardTitle, { color: theme.accent }]}>انتخاب ظاهر برنامه</Text>
            {themes.map(t => (
              <Pressable key={t.id} onPress={() => chooseTheme(t.id)} style={[styles.themeRow, { borderColor: t.accent, backgroundColor: t.bg }]}>
                <Text style={{ color: t.text, fontSize: 15 }}>{t.name}</Text>
                <Text style={{ color: t.accent, fontWeight: "bold" }}>{themeId === t.id ? "✓ انتخاب شده" : "انتخاب"}</Text>
              </Pressable>
            ))}
            <View style={styles.switchRow}>
              <Text style={[styles.body, { color: theme.text }]}>راهنمای صوتی</Text>
              <Switch value={speechOn} onValueChange={setSpeechOn} />
            </View>
            <Pressable onPress={() => speak("به برنامه رازهای کف دست خوش آمدید. این برنامه برای آشنایی فرهنگی و سرگرمی طراحی شده است.")}>
              <Text style={[styles.link, { color: theme.accent }]}>پخش نمونه صدا</Text>
            </Pressable>
          </View>
        )}

        <Pressable style={[styles.primary, { backgroundColor: theme.panel, borderColor: theme.accent, borderWidth: 1 }]} onPress={() => speak("رازهای کف دست. طراحی و ایده‌پردازی: Mehdi Fatahi.")}>
          <Text style={[styles.primaryText, { color: theme.text }]}>معرفی صوتی برنامه</Text>
        </Pressable>

        {card("درباره برنامه", "طراحی و ایده‌پردازی: Mehdi Fatahi")}
        <Text style={[styles.footer, { color: theme.text }]}>نسخه ۰٫۱٫۰ • تصاویر در نسخه کامل فقط روی دستگاه نگهداری خواهند شد.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { padding: 20, paddingBottom: 42, gap: 16 },
  eyebrow: { fontSize: 11, letterSpacing: 2, textAlign: "center", marginTop: 16 },
  title: { fontSize: 30, fontWeight: "800", textAlign: "center" },
  subtitle: { fontSize: 14, textAlign: "center", opacity: 0.8, lineHeight: 23 },
  hero: { borderWidth: 1, borderRadius: 22, padding: 22, alignItems: "center", gap: 10 },
  heroMark: { fontSize: 42 },
  heroTitle: { fontSize: 19, fontWeight: "700" },
  card: { borderRadius: 18, padding: 18, gap: 10 },
  cardTitle: { fontSize: 17, fontWeight: "700" },
  body: { fontSize: 14, lineHeight: 25 },
  primary: { borderRadius: 14, padding: 15, alignItems: "center" },
  primaryText: { color: "#171717", fontSize: 15, fontWeight: "700" },
  themeRow: { borderWidth: 1, borderRadius: 12, padding: 13, marginTop: 8, flexDirection: "row", justifyContent: "space-between" },
  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 12 },
  link: { fontWeight: "700", paddingTop: 10 },
  footer: { textAlign: "center", fontSize: 11, opacity: 0.65, lineHeight: 20 }
});