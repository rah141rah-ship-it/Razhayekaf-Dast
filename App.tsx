import React, { useEffect, useRef, useState } from "react";
import { SafeAreaView, ScrollView, View, Text, Pressable, StyleSheet, Switch, Image, ActivityIndicator } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Speech from "expo-speech";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system/legacy";
import Svg, { Line, Circle, Text as SvgText } from "react-native-svg";
import { StatusBar } from "expo-status-bar";

const themes = [
  { id: "emerald", name: "زمردی سلطنتی", bg: "#071D18", panel: "#12382D", accent: "#D6B45D", text: "#F4F0E4" },
  { id: "midnight", name: "آبی نیمه‌شب", bg: "#081629", panel: "#142D4B", accent: "#AFC9E8", text: "#F2F6FC" },
  { id: "ruby", name: "یاقوتی", bg: "#260D18", panel: "#4A192A", accent: "#E5B86B", text: "#FFF1F2" },
  { id: "ivory", name: "سفید سلطنتی", bg: "#F4F0E6", panel: "#E6DDC9", accent: "#94702E", text: "#25231F" },
  { id: "cosmic", name: "بنفش کیهانی", bg: "#1A102B", panel: "#34204D", accent: "#C9B2F0", text: "#F7F1FF" },
  { id: "graphite", name: "گرافیتی", bg: "#17191B", panel: "#2B2F32", accent: "#C98C65", text: "#F2F2F0" }
];

const lineTypes = [
  { id: "heart", name: "خط قلب", color: "#F07878" },
  { id: "head", name: "خط سر", color: "#75B9F2" },
  { id: "life", name: "خط زندگی", color: "#73D49A" },
  { id: "fate", name: "خط سرنوشت", color: "#D5A2F0" }
] as const;

type LineType = typeof lineTypes[number]["id"];
type PalmLine = { id: string; type: LineType; x1: number; y1: number; x2: number; y2: number };

const IMAGE_KEY = "saved-palm-image";
const LINES_KEY = "saved-palm-lines";

export default function App() {
  const [themeId, setThemeId] = useState("emerald");
  const [speechOn, setSpeechOn] = useState(true);
  const [settings, setSettings] = useState(false);
  const [handImage, setHandImage] = useState<string | null>(null);
  const [imageBusy, setImageBusy] = useState(false);
  const [imageError, setImageError] = useState("");
  const [activeLine, setActiveLine] = useState<LineType>("heart");
  const [annotations, setAnnotations] = useState<PalmLine[]>([]);
  const [draftLine, setDraftLine] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const [imageBox, setImageBox] = useState({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [navigationMode, setNavigationMode] = useState(false);
  const [editingEndpoint, setEditingEndpoint] = useState<{ lineId: string; endpoint: "start" | "end" } | null>(null);
  const gestureRef = useRef<any>(null);
  const theme = themes.find(t => t.id === themeId) || themes[0];

  useEffect(() => {
    (async () => {
      try {
        const [savedTheme, savedImage, savedLines] = await Promise.all([
          AsyncStorage.getItem("app-theme"),
          AsyncStorage.getItem(IMAGE_KEY),
          AsyncStorage.getItem(LINES_KEY)
        ]);
        if (savedTheme && themes.some(t => t.id === savedTheme)) setThemeId(savedTheme);
        if (savedImage) {
          const info = await FileSystem.getInfoAsync(savedImage);
          if (info.exists) {
            setHandImage(savedImage);
            if (savedLines) {
              try {
                const parsed = JSON.parse(savedLines);
                if (Array.isArray(parsed)) setAnnotations(parsed);
              } catch {
                await AsyncStorage.removeItem(LINES_KEY);
              }
            }
          } else {
            await Promise.all([AsyncStorage.removeItem(IMAGE_KEY), AsyncStorage.removeItem(LINES_KEY)]);
          }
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
      await AsyncStorage.removeItem(LINES_KEY);
      setAnnotations([]);
      setHandImage(destination);
      setDraftLine(null);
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
    await Promise.all([AsyncStorage.removeItem(IMAGE_KEY), AsyncStorage.removeItem(LINES_KEY)]);
    setHandImage(null);
    setAnnotations([]);
    setDraftLine(null);
    setImageError("");
  };

  const imageOffset = () => ({
    x: (imageBox.width - imageBox.width * zoom) / 2 + pan.x,
    y: (imageBox.height - imageBox.height * zoom) / 2 + pan.y
  });

  const pointFromEvent = (event: any) => {
    const offset = imageOffset();
    return {
      x: Math.max(0, Math.min(1, (event.nativeEvent.locationX - offset.x) / Math.max(1, imageBox.width * zoom))),
      y: Math.max(0, Math.min(1, (event.nativeEvent.locationY - offset.y) / Math.max(1, imageBox.height * zoom)))
    };
  };

  const touchDistance = (touches: any[]) => {
    if (!touches || touches.length < 2) return 0;
    const dx = touches[0].pageX - touches[1].pageX;
    const dy = touches[0].pageY - touches[1].pageY;
    return Math.sqrt(dx * dx + dy * dy);
  };

  const startDrawing = (event: any) => {
    const touches = event.nativeEvent.touches || [];
    if (navigationMode) {
      gestureRef.current = {
        mode: "navigate",
        zoom,
        pan,
        distance: touchDistance(touches)
      };
      return;
    }
    const p = pointFromEvent(event);
    const offset = imageOffset();
    const sx = event.nativeEvent.locationX;
    const sy = event.nativeEvent.locationY;
    let nearest: { lineId: string; endpoint: "start" | "end"; distance: number } | null = null;
    annotations.forEach(line => {
      (["start", "end"] as const).forEach(endpoint => {
        const x = offset.x + (endpoint === "start" ? line.x1 : line.x2) * imageBox.width * zoom;
        const y = offset.y + (endpoint === "start" ? line.y1 : line.y2) * imageBox.height * zoom;
        const distance = Math.hypot(sx - x, sy - y);
        if (distance < 26 && (!nearest || distance < nearest.distance)) nearest = { lineId: line.id, endpoint, distance };
      });
    });
    if (nearest) {
      setEditingEndpoint({ lineId: nearest.lineId, endpoint: nearest.endpoint });
      gestureRef.current = { mode: "edit", lineId: nearest.lineId, endpoint: nearest.endpoint };
      return;
    }
    setEditingEndpoint(null);
    setDraftLine({ x1: p.x, y1: p.y, x2: p.x, y2: p.y });
    gestureRef.current = { mode: "draw" };
  };

  const moveDrawing = (event: any) => {
    const gesture = gestureRef.current;
    const touches = event.nativeEvent.touches || [];
    if (gesture?.mode === "navigate") {
      const distance = touchDistance(touches);
      if (touches.length >= 2 && distance > 0) {
        const nextZoom = Math.max(1, Math.min(4, gesture.zoom * distance / Math.max(1, gesture.distance || distance)));
        setZoom(nextZoom);
      } else if (touches.length === 1) {
        const dx = event.nativeEvent.locationX - (gesture.lastX ?? event.nativeEvent.locationX);
        const dy = event.nativeEvent.locationY - (gesture.lastY ?? event.nativeEvent.locationY);
        gesture.lastX = event.nativeEvent.locationX;
        gesture.lastY = event.nativeEvent.locationY;
        setPan(previous => ({ x: previous.x + dx, y: previous.y + dy }));
      }
      return;
    }
    const p = pointFromEvent(event);
    if (gesture?.mode === "edit" && gesture.lineId) {
      setAnnotations(previous => previous.map(line => line.id !== gesture.lineId ? line :
        gesture.endpoint === "start" ? { ...line, x1: p.x, y1: p.y } : { ...line, x2: p.x, y2: p.y }));
      return;
    }
    if (gesture?.mode === "draw" && draftLine) {
      setDraftLine(previous => previous ? { ...previous, x2: p.x, y2: p.y } : null);
    }
  };

  const finishDrawing = (event: any) => {
    const gesture = gestureRef.current;
    if (gesture?.mode === "draw" && draftLine) {
      const p = pointFromEvent(event);
      const completed = { ...draftLine, x2: p.x, y2: p.y };
      const distance = Math.hypot(completed.x2 - completed.x1, completed.y2 - completed.y1);
      if (distance > 0.012) {
        setAnnotations(previous => [...previous, { ...completed, id: String(Date.now()), type: activeLine }]);
      }
    }
    setDraftLine(null);
    setEditingEndpoint(null);
    gestureRef.current = null;
  };

  const changeZoom = (delta: number) => setZoom(value => Math.max(1, Math.min(4, Number((value + delta).toFixed(2)))));
  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const undoLine = () => setAnnotations(previous => previous.slice(0, -1));
  const clearLines = () => {
    setAnnotations([]);
    setDraftLine(null);
  };

  useEffect(() => {
    if (handImage) AsyncStorage.setItem(LINES_KEY, JSON.stringify(annotations)).catch(() => setImageError("ذخیره خطوط انجام نشد."));
  }, [annotations, handImage]);

  const card = (title: string, body: string) => (
    <View style={[styles.card, { backgroundColor: theme.panel }]}>
      <Text style={[styles.cardTitle, { color: theme.accent }]}>{title}</Text>
      <Text style={[styles.body, { color: theme.text }]}>{body}</Text>
    </View>
  );

  const currentLineColor = lineTypes.find(item => item.id === activeLine)?.color || theme.accent;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <StatusBar style={themeId === "ivory" ? "dark" : "light"} />
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={[styles.eyebrow, { color: theme.accent }]}>PALM INSIGHT • نسخه ۰٫۴٫۰</Text>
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
              <View
                style={styles.imageStage}
                onLayout={event => setImageBox({ width: event.nativeEvent.layout.width, height: event.nativeEvent.layout.height })}
                onStartShouldSetResponder={() => true}
                onMoveShouldSetResponder={() => true}
                onResponderGrant={startDrawing}
                onResponderMove={moveDrawing}
                onResponderRelease={finishDrawing}
                onResponderTerminate={() => { setDraftLine(null); setEditingEndpoint(null); gestureRef.current = null; }}
              >
                <View pointerEvents="none" style={{ position: "absolute", width: imageBox.width * zoom, height: imageBox.height * zoom, left: imageOffset().x, top: imageOffset().y }}>
                <Image source={{ uri: handImage }} style={{ width: "100%", height: "100%" }} resizeMode="stretch" />
                {imageBox.width > 0 && imageBox.height > 0 && (
                  <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width={imageBox.width * zoom} height={imageBox.height * zoom}>
                    {annotations.map(line => {
                      const info = lineTypes.find(item => item.id === line.type);
                      return (
                        <React.Fragment key={line.id}>
                          <Line x1={line.x1 * imageBox.width * zoom} y1={line.y1 * imageBox.height * zoom} x2={line.x2 * imageBox.width * zoom} y2={line.y2 * imageBox.height * zoom} stroke={info?.color || "#FFFFFF"} strokeWidth="4" strokeLinecap="round" />
                          <Circle cx={line.x1 * imageBox.width * zoom} cy={line.y1 * imageBox.height * zoom} r="5" fill={info?.color || "#FFFFFF"} />
                          <Circle cx={line.x2 * imageBox.width * zoom} cy={line.y2 * imageBox.height * zoom} r="5" fill={info?.color || "#FFFFFF"} />
                          <SvgText x={(line.x1 + line.x2) * imageBox.width * zoom / 2} y={(line.y1 + line.y2) * imageBox.height * zoom / 2 - 8} fill={info?.color || "#FFFFFF"} fontSize="12" fontWeight="bold">{info?.name || ""}</SvgText>
                        </React.Fragment>
                      );
                    })}
                    {draftLine && <Line x1={draftLine.x1 * imageBox.width * zoom} y1={draftLine.y1 * imageBox.height * zoom} x2={draftLine.x2 * imageBox.width * zoom} y2={draftLine.y2 * imageBox.height * zoom} stroke={currentLineColor} strokeWidth="4" strokeDasharray="7 5" strokeLinecap="round" />}
                  </Svg>
                )}
                </View>
              </View>
              <View style={styles.actionRow}>
                <Pressable onPress={() => setNavigationMode(false)} style={[styles.smallButton, { backgroundColor: !navigationMode ? theme.accent : theme.panel, borderWidth: 1, borderColor: theme.accent }]}>
                  <Text style={[styles.body, { color: !navigationMode ? "#171717" : theme.text }]}>حالت ترسیم و اصلاح</Text>
                </Pressable>
                <Pressable onPress={() => setNavigationMode(true)} style={[styles.smallButton, { backgroundColor: navigationMode ? theme.accent : theme.panel, borderWidth: 1, borderColor: theme.accent }]}>
                  <Text style={[styles.body, { color: navigationMode ? "#171717" : theme.text }]}>حالت جابه‌جایی و بزرگ‌نمایی</Text>
                </Pressable>
              </View>
              <View style={styles.actionRow}>
                <Pressable onPress={() => changeZoom(-0.25)} disabled={zoom <= 1} style={[styles.smallButton, { backgroundColor: theme.panel, borderWidth: 1, borderColor: theme.accent, opacity: zoom <= 1 ? 0.4 : 1 }]}>
                  <Text style={[styles.body, { color: theme.text }]}>− کوچک‌نمایی</Text>
                </Pressable>
                <Pressable onPress={() => changeZoom(0.25)} disabled={zoom >= 4} style={[styles.smallButton, { backgroundColor: theme.panel, borderWidth: 1, borderColor: theme.accent, opacity: zoom >= 4 ? 0.4 : 1 }]}>
                  <Text style={[styles.body, { color: theme.text }]}>+ بزرگ‌نمایی</Text>
                </Pressable>
                <Pressable onPress={resetView} style={[styles.smallButton, { backgroundColor: theme.panel, borderWidth: 1, borderColor: theme.accent }]}>
                  <Text style={[styles.body, { color: theme.text }]}>بازنشانی</Text>
                </Pressable>
              </View>
              <Text style={[styles.hint, { color: theme.text }]}>بزرگ‌نمایی: {Math.round(zoom * 100)}٪ • در حالت جابه‌جایی، یک انگشت تصویر را حرکت می‌دهد و دو انگشت بزرگ‌نمایی می‌کنند.</Text>
              <Text style={[styles.body, { color: theme.text }]}>{navigationMode ? "حالت جابه‌جایی فعال است." : "برای اصلاح دقیق، در حالت ترسیم یکی از دو سر خط را لمس و جابه‌جا کنید؛ برای افزودن خط جدید از بخش خالی تصویر بکشید."}</Text>
              <View style={styles.toolGrid}>
                {lineTypes.map(item => (
                  <Pressable key={item.id} onPress={() => setActiveLine(item.id)} style={[styles.toolButton, { borderColor: item.color, backgroundColor: activeLine === item.id ? item.color : theme.bg }]}>
                    <Text style={{ color: activeLine === item.id ? "#171717" : theme.text, fontWeight: "700" }}>{item.name}</Text>
                  </Pressable>
                ))}
              </View>
              <Text style={[styles.hint, { color: theme.text }]}>خط انتخاب‌شده: {lineTypes.find(item => item.id === activeLine)?.name} • تعداد خطوط ثبت‌شده: {annotations.length}</Text>
              <View style={styles.actionRow}>
                <Pressable onPress={undoLine} disabled={annotations.length === 0} style={[styles.smallButton, { backgroundColor: theme.panel, borderWidth: 1, borderColor: theme.accent, opacity: annotations.length ? 1 : 0.45 }]}>
                  <Text style={[styles.body, { color: theme.text }]}>حذف آخرین خط</Text>
                </Pressable>
                <Pressable onPress={clearLines} disabled={annotations.length === 0} style={[styles.smallButton, { backgroundColor: theme.panel, borderWidth: 1, borderColor: theme.accent, opacity: annotations.length ? 1 : 0.45 }]}>
                  <Text style={[styles.body, { color: theme.text }]}>پاک‌کردن همه خطوط</Text>
                </Pressable>
              </View>
              <Pressable onPress={removeHandImage}>
                <Text style={[styles.link, { color: theme.accent }]}>حذف تصویر و خطوط ذخیره‌شده</Text>
              </Pressable>
            </View>
          ) : (
            <Text style={[styles.hint, { color: theme.text }]}>هنوز تصویری انتخاب نشده است.</Text>
          )}
          {!!imageError && <Text style={styles.error}>{imageError}</Text>}
        </View>

        {card("راهنمای ترسیم", "یکی از چهار عنوان را انتخاب کنید و خط متناظر را با کشیدن انگشت روی تصویر مشخص کنید. خطوط و مختصات آن‌ها روی همین دستگاه ذخیره می‌شوند. برای اصلاح، آخرین خط را حذف و دوباره رسم کنید.")}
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
        <Text style={[styles.footer, { color: theme.text }]}>نسخه ۰٫۴٫۰ • بزرگ‌نمایی، جابه‌جایی و اصلاح نقاط خطوط</Text>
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
  smallButton: { borderRadius: 12, paddingVertical: 12, paddingHorizontal: 10, alignItems: "center", justifyContent: "center", flex: 1 },
  smallButtonText: { color: "#171717", fontSize: 13, fontWeight: "700" },
  actionRow: { flexDirection: "row", gap: 10, width: "100%" },
  previewWrap: { width: "100%", alignItems: "center", gap: 10 },
  imageStage: { width: "100%", aspectRatio: 4 / 5, borderRadius: 14, overflow: "hidden", backgroundColor: "#00000022" },
  preview: { width: "100%", height: "100%" },
  hint: { opacity: 0.78, fontSize: 13, textAlign: "center", lineHeight: 22 },
  error: { color: "#FF7777", fontSize: 13, textAlign: "center" },
  themeRow: { borderWidth: 1, borderRadius: 12, padding: 13, marginTop: 8, flexDirection: "row", justifyContent: "space-between" },
  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 12 },
  link: { fontWeight: "700", paddingTop: 10 },
  toolGrid: { width: "100%", flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center" },
  toolButton: { borderWidth: 1.5, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12, minWidth: "46%", alignItems: "center" },
  footer: { textAlign: "center", fontSize: 11, opacity: 0.65, lineHeight: 20 }
});
