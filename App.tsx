import React, { useEffect, useState } from "react";
import { SafeAreaView, ScrollView, View, Text, Pressable, StyleSheet, Switch, Image, ActivityIndicator } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Speech from "expo-speech";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system/legacy";
import { StatusBar } from "expo-status-bar";

const themes = [
  { id: "emerald", name: "زمردی سلطنتی", bg: "#071D18", panel: "#12382D", accent: "#D6B45D", text: "#F4F0E4" },
  { id: "midnight", name: "آبی نیمه‌شب", bg: "#081629", panel: "#142D4B", accent: "#AFC9E8", text: "#F2F6FC" },
  { id: "ruby", name: "یاقوتی", bg: "#260D18", panel: "#4A192A", accent: "#E5B86B", text: "#FFF1F2" },
  { id: "ivory", name: "سفید سلطنتی", bg: "#F4F0E6", panel: "#E6DDC9", accent: "#94702E", text: "#25231F" },
  { id: "cosmic", name: "بنفش کیهانی", bg: "#1A102B", panel: "#34204D", accent: "#C9B2F0", text: "#F7F1FF" },
  { id: "graphite", name: "گرافیتی", bg: "#17191B", panel: "#2B2F32", accent: "#C98C65", text: "#F2F2F0" }
];

const IMAGE_KEY = "saved-palm-image";

export default function App() {
  const [themeId, setThemeId] = useState("emerald");
  const [speechOn, setSpeechOn] = useState(true);
  const [settings, setSettings] = useState(false);
  const [handImage, setHandImage] = useState<string | null>(null);
  const [imageBusy, setImageBusy] = useState(false);
  const [imageError, setImageError] = useState("");
  const theme = themes.find(t => t.id === themeId) || themes[0];

  useEffect(() => {
    (async () => {
      try {
        const [savedTheme, savedImage] = await Promise.all([
          AsyncStorage.getItem("app-theme"),
          AsyncStorage.getItem(IMAGE_KEY)
        ]);
        if (savedTheme && themes.some(t => t.id === savedTheme)) setThemeId(savedTheme);
        if (savedImage) {
          const info = await FileSystem.getInfoAsync(savedImage);
          if (info.exists) setHandImage(savedImage);
          else await AsyncStorage.removeItem(IMAGE_KEY);
        }
      } catch {
        setImageError("بازیابی اطلاعات ذخیره‌شده انجام نشد.");
      }
    })();
  }, []);

  const chooseTheme = async (id: string) => {
    setThemeId(id);
    await AsyncStorage.setItem("app-theme", id);
  };

  const speak = (message: string) => {
    if (!speechOn) return;
    Speech.stop();
    Speech.speak(message, { language: "fa-IR", rate: 0.82, pitch: 0.82 });
  };

  const selectHandImage = async (fromCamera: boolean) => {
    setImageError("");
    try {
      const permission = fromCamera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setImageError("برای انتخاب یا ثبت تصویر، اجازه دسترسی لازم است.");
        return;
      }

      const result = fromCamera
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [4, 5], quality: 0.9 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [4, 5], quality: 0.9 });

      if (result.canceled || !result.assets?.[0]?.uri) return;

      setImageBusy(true);
      const sourceUri = result.assets[0].uri;
      const directory = FileSystem.documentDirectory;
      if (!directory) throw new Error("فضای ذخیره‌سازی در دسترس نیست.");
      const destination = directory + "palm-" + Date.now() + ".jpg";
      await FileSystem.copyAsync({ from: sourceUri, to: destination });

      if (handImage && handImage.startsWith(directory)) {
        await FileSystem.deleteAsync(handImage, { idempotent: true }).catch(() => undefined);
      }
      await AsyncStorage.setItem(IMAGE_KEY, destination);
      setHandImage(destination);
    } catch {
      setImageError("ذخیره تصویر انجام نشد. دوباره تلاش کنید.");
    } finally {
      setImageBusy(false);
    }
  };

  const removeHandImage = async () => {
    if (handImage && FileSystem.documentDirectory && handImage.startsWith(FileSystem.documentDirectory)) {
      await FileSystem.deleteAsync(handImage, { idempotent: true }).catch(() => undefined);
    }
    await AsyncStorage.removeItem(IMAGE_KEY);
    setHandImage(null);
    setImageError("");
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
        <Text style={[styles.eyebrow, { color: theme.accent }]}>PALM INSIGHT • نسخه ۰٫۲٫۰</Text>
        <Text style={[styles.title, { color: theme.text }]}>رازهای کف دست</Text>
        <Text style={[styles.subtitle, { color: theme.text }]}>نگاهی فرهنگی و سرگرم‌کننده به نمادهای سنتی کف‌بینی</Text>

        <View style={[styles.hero, { borderColor: theme.accent }]}>
          <Text style={[styles.heroMark, { color: theme.accent }]}>✧</Text>
          <Text style={[styles.heroTitle, { color: theme.text }]}>ثبت تصویر کف دست</Text>
          <Text style={[styles.body, { color: theme.text }]}>تصویر را با دوربین ثبت کنید یا از گالری انتخاب کنید. فایل در فضای داخلی همین برنامه ذخیره می‌شود و به سرور ارسال نمی‌شود.</Text>
          <View style={styles.actionRow}>
            <Pressable style={[styles.smallButton, { backgroundColor: theme.accent }]} onPress={() => selectHandImage(true)} disabled={imageBusy}>
              <Text style={styles.smallButtonText}>باز کردن دوربین</Text>
            </Pressable>
            <Pressable style={[styles.smallButton, { backgroundColor: theme.accent }]} onPress={() => selectHandImage(false)} disabled={imageBusy}>
              <Text style={styles.smallButtonText}>انتخاب از گالری</Text>
            </Pressable>
          </View>
          {imageBusy && <ActivityIndicator color={theme.accent} />}
          {handImage ? (
            <View style={styles.previewWrap}>
              <Image source={{ uri: handImage }} style={styles.preview} resizeMode="contain" />
              <Text style={[styles.body, { color: theme.text }]}>تصویر روی همین دستگاه ذخیره شده است.</Text>
              <Pressable onPress={removeHandImage}>
                <Text style={[styles.link, { color: theme.accent }]}>حذف تصویر ذخیره‌شده</Text>
              </Pressable>
            </View>
          ) : (
            <Text style={[styles.hint, { color: theme.text }]}>هنوز تصویری انتخاب نشده است.</Text>
          )}
          {!!imageError && <Text style={styles.error}>{imageError}</Text>}
        </View>

        {card("مرحله بعدی تحلیل", "در این نسخه تصویر ثبت و به‌صورت محلی نگهداری می‌شود. تشخیص خودکار خطوط و ترسیم آن‌ها هنوز اضافه نشده است؛ بنابراین فعلاً نتیجه یا پیش‌بینی از روی تصویر ارائه نمی‌شود.")}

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
        {card("یادآوری مهم", "کف‌بینی روش علمی اثبات‌شده‌ای برای شناخت شخصیت، پیش‌بینی آینده یا تشخیص سلامت نیست. مطالب برنامه صرفاً جنبه فرهنگی و سرگرمی دارند.")}
        <Text style={[styles.footer, { color: theme.text }]}>نسخه ۰٫۲٫۰ • مدیریت تصویر به‌صورت محلی روی دستگاه</Text>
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
  hero: { borderWidth: 1, borderRadius: 22, padding: 18, alignItems: "center", gap: 12 },
  heroMark: { fontSize: 42 },
  heroTitle: { fontSize: 19, fontWeight: "700" },
  card: { borderRadius: 18, padding: 18, gap: 10 },
  cardTitle: { fontSize: 17, fontWeight: "700" },
  body: { fontSize: 14, lineHeight: 25, textAlign: "right" },
  primary: { borderRadius: 14, padding: 15, alignItems: "center" },
  primaryText: { color: "#171717", fontSize: 15, fontWeight: "700" },
  smallButton: { borderRadius: 12, paddingVertical: 12, paddingHorizontal: 15, alignItems: "center", flex: 1 },
  smallButtonText: { color: "#171717", fontSize: 13, fontWeight: "700" },
  actionRow: { flexDirection: "row", gap: 10, width: "100%" },
  previewWrap: { width: "100%", alignItems: "center", gap: 8 },
  preview: { width: "100%", height: 300, borderRadius: 14, backgroundColor: "#00000022" },
  hint: { opacity: 0.75, fontSize: 13 },
  error: { color: "#FF7777", fontSize: 13, textAlign: "center" },
  themeRow: { borderWidth: 1, borderRadius: 12, padding: 13, marginTop: 8, flexDirection: "row", justifyContent: "space-between" },
  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 12 },
  link: { fontWeight: "700", paddingTop: 10 },
  footer: { textAlign: "center", fontSize: 11, opacity: 0.65, lineHeight: 20 }
});
