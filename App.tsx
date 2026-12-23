import React, { useEffect, useRef, useState } from "react";
import { SafeAreaView, ScrollView, View, Text, Pressable, StyleSheet, Switch, Image, ActivityIndicator, Linking } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Speech from "expo-speech";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import Svg, { Line, Circle, Path, Text as SvgText } from "react-native-svg";
import { detectPalmLines, type AutoPalmPaths } from "./palm-ai";
import { StatusBar } from "expo-status-bar";
import { palmistryTopics, palmistrySources } from "./palmistry-library-fa";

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

const imageKey = (hand: "right" | "left") => "saved-palm-image-" + hand;
const linesKey = (hand: "right" | "left") => "saved-palm-lines-" + hand;
const traditionalMeanings: Record<LineType, string> = {
heart: "در تعبیرهای سنتی، خط قلب نمادی برای موضوعات عاطفی دانسته می‌شود؛ این برداشت فرهنگی است و درباره روابط یا آینده نتیجه قطعی نمی‌دهد.",
head: "در روایت‌های سنتی، خط سر را به شیوه فکر کردن و تصمیم‌گیری نسبت می‌دهند؛ این معنا پشتوانه تشخیصی یا علمی ندارد.",
life: "در باورهای قدیمی، خط زندگی نمادی از سرزندگی و تجربه‌هاست؛ طول یا شکل آن طول عمر یا وضعیت سلامت را مشخص نمی‌کند.",
fate: "در تعبیر سنتی، خط سرنوشت را به مسیر شغلی و مسئولیت‌ها پیوند می‌دهند؛ وجود یا نبود آن آینده را پیش‌بینی نمی‌کند."
};

export default function App() {
  const [themeId, setThemeId] = useState("emerald");
  const [speechOn, setSpeechOn] = useState(true);
  const [speechRate, setSpeechRate] = useState(0.78);
  const [speechPitch, setSpeechPitch] = useState(0.78);
  const [speechVoices, setSpeechVoices] = useState<any[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<string | undefined>();
  const [comparisonCounts, setComparisonCounts] = useState<Record<LineType, number>>({ heart: 0, head: 0, life: 0, fate: 0 });
  const [comparisonImage, setComparisonImage] = useState<string | null>(null);
  const [comparisonLines, setComparisonLines] = useState<PalmLine[]>([]);
  const [autoPaths, setAutoPaths] = useState<AutoPalmPaths | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiProgress, setAiProgress] = useState(0);
  const [aiMessage, setAiMessage] = useState("");
  const [settings, setSettings] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryExpanded, setLibraryExpanded] = useState<string | null>(null);
  const [fateGuide, setFateGuide] = useState<any | null>(null);
  const [fateGuideLoading, setFateGuideLoading] = useState(false);
  const [fateGuideError, setFateGuideError] = useState("");
  const [handImage, setHandImage] = useState<string | null>(null);
  const [activeHand, setActiveHand] = useState<"right" | "left">("right");
  const [handCounts, setHandCounts] = useState({ right: 0, left: 0 });
  const [imageBusy, setImageBusy] = useState(false);
  const [imageError, setImageError] = useState("");
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfMessage, setPdfMessage] = useState("");
  const [activeLine, setActiveLine] = useState<LineType>("heart");
  const [annotations, setAnnotations] = useState<PalmLine[]>([]);
  const [draftLine, setDraftLine] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const [imageBox, setImageBox] = useState({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [navigationMode, setNavigationMode] = useState(false);
  const [editingEndpoint, setEditingEndpoint] = useState<{ lineId: string; endpoint: "start" | "end" } | null>(null);
  const aiTargetRef = useRef<{ uri: string; hand: "right" | "left" } | null>(null);
  const gestureRef = useRef<any>(null);
  const theme = themes.find(t => t.id === themeId) || themes[0];

  useEffect(() => {
    (async () => {
      try {
        const [savedTheme, savedSpeech, savedImage, savedLines] = await Promise.all([
          AsyncStorage.getItem("app-theme"),
          AsyncStorage.getItem("speech-enabled"),
          AsyncStorage.getItem(imageKey(activeHand)).then(value => value || AsyncStorage.getItem("saved-palm-image")),
          AsyncStorage.getItem(linesKey(activeHand)).then(value => value || AsyncStorage.getItem("saved-palm-lines"))
        ]);
        if (savedTheme && themes.some(t => t.id === savedTheme)) setThemeId(savedTheme);
        if (savedSpeech === "false") setSpeechOn(false);
        if (savedSpeech === "true") setSpeechOn(true);
        const [savedRate, savedPitch, savedVoice] = await Promise.all([AsyncStorage.getItem("speech-rate"), AsyncStorage.getItem("speech-pitch"), AsyncStorage.getItem("speech-voice")]);
        if (savedRate) setSpeechRate(Math.max(0.55, Math.min(1.05, Number(savedRate) || 0.78)));
        if (savedPitch) setSpeechPitch(Math.max(0.65, Math.min(1.15, Number(savedPitch) || 0.78)));
        if (savedVoice) setSelectedVoice(savedVoice);
        const voices = await Speech.getAvailableVoicesAsync().catch(() => []);
        const faVoices = voices.filter((v: any) => String(v.language || "").toLowerCase().startsWith("fa"));
        setSpeechVoices(faVoices);
        const savedVoiceAvailable = savedVoice && faVoices.some((voice: any) => voice.identifier === savedVoice);
        if (savedVoiceAvailable) setSelectedVoice(savedVoice);
        else if (faVoices.length) {
          setSelectedVoice(faVoices[0].identifier);
          await AsyncStorage.setItem("speech-voice", faVoices[0].identifier);
        } else {
          setSelectedVoice(undefined);
          await AsyncStorage.removeItem("speech-voice");
        }
        if (savedImage) {
          const info = await FileSystem.getInfoAsync(savedImage);
          if (info.exists) {
            setHandImage(savedImage);
            if (savedLines) {
              try {
                const parsed = JSON.parse(savedLines);
                if (Array.isArray(parsed)) {
                  const validLines = parsed.filter((line: any) => line && ["heart", "head", "life", "fate"].includes(line.type) && [line.x1, line.y1, line.x2, line.y2].every((v: any) => typeof v === "number" && Number.isFinite(v)));
                  setAnnotations(validLines);
                  setHandCounts(previous => ({ ...previous, [activeHand]: validLines.length }));
                }
              } catch {
                await AsyncStorage.removeItem(linesKey(activeHand));
              }
            }
          } else {
            await Promise.all([AsyncStorage.removeItem(imageKey(activeHand)), AsyncStorage.removeItem(linesKey(activeHand))]);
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
    Speech.speak(message, { language: "fa-IR", rate: speechRate, pitch: speechPitch, voice: selectedVoice });
  };

  const selectHandImage = async (fromCamera: boolean) => {
    aiTargetRef.current = null;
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
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.9 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.9 });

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
      await AsyncStorage.setItem(imageKey(activeHand), destination);
      await AsyncStorage.removeItem(linesKey(activeHand));
      setAnnotations([]);
      setAutoPaths(null);
      setAiMessage("");
      setHandImage(destination);
      setDraftLine(null);
    } catch {
      setImageError("ذخیره تصویر انجام نشد. دوباره تلاش کنید.");
    } finally {
      setImageBusy(false);
    }
  };

  const removeHandImage = async () => {
    aiTargetRef.current = null;
    if (handImage && FileSystem.documentDirectory && handImage.startsWith(FileSystem.documentDirectory)) {
      await FileSystem.deleteAsync(handImage, { idempotent: true }).catch(() => undefined);
    }
    await Promise.all([AsyncStorage.removeItem(imageKey(activeHand)), AsyncStorage.removeItem(linesKey(activeHand))]);
    setHandImage(null);
    setAnnotations([]);
    setAutoPaths(null);
    setAiMessage("");
    setHandCounts(previous => ({ ...previous, [activeHand]: 0 }));
    setDraftLine(null);
    setImageError("");
  };

  const switchHand = async (nextHand: "right" | "left") => {
    if (nextHand === activeHand) return;
    aiTargetRef.current = null;
    try {
      if (handImage) await AsyncStorage.setItem(imageKey(activeHand), handImage);
      await AsyncStorage.setItem(linesKey(activeHand), JSON.stringify(annotations));
      setHandCounts(previous => ({ ...previous, [activeHand]: annotations.length }));
      const values = await Promise.all([AsyncStorage.getItem(imageKey(nextHand)), AsyncStorage.getItem(linesKey(nextHand))]);
      let nextImage: string | null = null;
      if (values[0]) { const info = await FileSystem.getInfoAsync(values[0]); if (info.exists) nextImage = values[0]; else await AsyncStorage.removeItem(imageKey(nextHand)); }
      let nextLines: PalmLine[] = [];
      if (nextImage && values[1]) { try { const parsed = JSON.parse(values[1]); if (Array.isArray(parsed)) nextLines = parsed; } catch { await AsyncStorage.removeItem(linesKey(nextHand)); } }
      setActiveHand(nextHand); setHandImage(nextImage); setAnnotations(nextLines); setAutoPaths(null); setAiMessage("");
      setHandCounts(previous => ({ ...previous, [nextHand]: nextLines.length }));
      setDraftLine(null); setPdfMessage(""); setImageError(""); setZoom(1); setPan({ x: 0, y: 0 });
    } catch { setImageError("تعویض دست انجام نشد؛ فضای ذخیره‌سازی را بررسی کنید."); }
  };
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const otherHand = activeHand === "right" ? "left" : "right";
        const [rawImage, rawLines] = await Promise.all([AsyncStorage.getItem(imageKey(otherHand)), AsyncStorage.getItem(linesKey(otherHand))]);
        let validImage: string | null = null;
        if (rawImage) {
          const info = await FileSystem.getInfoAsync(rawImage);
          if (info.exists) validImage = rawImage;
          else await AsyncStorage.removeItem(imageKey(otherHand));
        }
        let other: PalmLine[] = [];
        try {
          const parsed = rawLines ? JSON.parse(rawLines) : [];
          if (Array.isArray(parsed)) other = parsed.filter(line => line && ["heart", "head", "life", "fate"].includes(line.type));
        } catch { await AsyncStorage.removeItem(linesKey(otherHand)); }
        const counts: Record<LineType, number> = { heart: 0, head: 0, life: 0, fate: 0 };
        other.forEach(line => { counts[line.type] += 1; });
        if (!cancelled) {
          setComparisonImage(validImage);
          setComparisonLines(other);
          setComparisonCounts(counts);
          setHandCounts(previous => ({ ...previous, [otherHand]: other.length }));
        }
      } catch {
        if (!cancelled) {
          setComparisonImage(null);
          setComparisonLines([]);
          setComparisonCounts({ heart: 0, head: 0, life: 0, fate: 0 });
        }
      }
    })();
    return () => { cancelled = true; };
  }, [activeHand, annotations]);
  const lineCount = (type: LineType) => annotations.filter(line => line.type === type).length;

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
    if (handImage) { AsyncStorage.setItem(linesKey(activeHand), JSON.stringify(annotations)).catch(() => setImageError("ذخیره خطوط انجام نشد.")); setHandCounts(previous => ({ ...previous, [activeHand]: annotations.length })); }
  }, [annotations, handImage, activeHand]);


  const runAutoDetection = async () => {
    if (!handImage || aiBusy) return;
    const target = { uri: handImage, hand: activeHand };
    aiTargetRef.current = target;
    setAiBusy(true);
    setAiProgress(0);
    setAiMessage("آماده‌سازی مدل و تصویر برای پردازش محلی...");
    try {
      const paths = await detectPalmLines(target.uri, target.hand, progress => setAiProgress(progress));
      const stillCurrent = aiTargetRef.current?.uri === target.uri && aiTargetRef.current?.hand === target.hand;
      if (!stillCurrent) return;
      setAutoPaths(paths);
      const found = [paths.heart, paths.head, paths.life].filter(path => path.length > 0).length;
      setAiMessage(found > 0 ? "پردازش تمام شد. خطوط احتمالی با رنگ‌های قرمز، آبی و سبز روی تصویر نمایش داده شدند؛ نتیجه را با دقت بازبینی و در صورت نیاز دستی اصلاح کنید." : "مدل نتوانست خطوط قابل‌نمایشی پیدا کند. نور، وضوح و زاویه تصویر را تغییر دهید و دوباره تلاش کنید.");
    } catch (error) {
      if (aiTargetRef.current?.uri === target.uri && aiTargetRef.current?.hand === target.hand) {
        setAiMessage(error instanceof Error ? error.message : "تشخیص خودکار انجام نشد. تصویر دیگری امتحان کنید.");
      }
    } finally {
      if (aiTargetRef.current?.uri === target.uri && aiTargetRef.current?.hand === target.hand) aiTargetRef.current = null;
      // This is the only active inference; always release the busy state even
      // when the user changed the selected hand or image while it was running.
      setAiBusy(false);
      setAiProgress(0);
    }
  };

  const createPdfReport = async () => {
    if (!handImage) {
      setPdfMessage("ابتدا تصویر کف دست را انتخاب کنید.");
      return;
    }
    setPdfBusy(true);
    setPdfMessage("");
    try {
      const base64 = await FileSystem.readAsStringAsync(handImage, {
        encoding: FileSystem.EncodingType.Base64
      });
      const svgLines = annotations.map(line => {
        const info = lineTypes.find(item => item.id === line.type);
        const color = info?.color || "#333333";
        const x1 = line.x1 * 1000;
        const y1 = line.y1 * 1250;
        const x2 = line.x2 * 1000;
        const y2 = line.y2 * 1250;
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + color + '" stroke-width="9" stroke-linecap="round"/>' +
          '<circle cx="' + x1 + '" cy="' + y1 + '" r="12" fill="' + color + '"/>' +
          '<circle cx="' + x2 + '" cy="' + y2 + '" r="12" fill="' + color + '"/>' +
          '<text x="' + mx + '" y="' + (my - 18) + '" fill="' + color + '" font-size="28" font-weight="bold" text-anchor="middle">' + (info?.name || "") + '</text>';
      }).join("");
      const autoSvg = autoPaths
        ? '<path d="' + autoPaths.heart + '" fill="none" stroke="#F07878" stroke-width="7" stroke-linecap="round"/>' +
          '<path d="' + autoPaths.head + '" fill="none" stroke="#75B9F2" stroke-width="7" stroke-linecap="round"/>' +
          '<path d="' + autoPaths.life + '" fill="none" stroke="#73D49A" stroke-width="7" stroke-linecap="round"/>'
        : "";
      const legend = lineTypes.map(item => {
        const count = annotations.filter(line => line.type === item.id).length;
        return '<div class="legend"><span class="dot" style="background:' + item.color + '"></span><span>' + item.name + ' : ' + count + '</span></div>';
      }).join("");
      const dateText = new Date().toLocaleDateString("fa-IR");
      const handLabel = activeHand === "right" ? "دست راست" : "دست چپ";
      const pdfInterpretations = lineTypes.map(item => '<p><strong>' + item.name + ':</strong> ' + (annotations.some(line => line.type === item.id) ? traditionalMeanings[item.id] : "برای این خط موردی ثبت نشده است.") + '</p>').join("");
      const pdfComparison = lineTypes.map(item => '<p>' + item.name + ': ' + handLabel + ' = ' + annotations.filter(line => line.type === item.id).length + ' | دست مقابل = ' + comparisonCounts[item.id] + '</p>').join("");
      const html = '<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><style>' +
        '@page{size:A4;margin:18mm}body{font-family:Tahoma,Arial,sans-serif;color:#242424;direction:rtl;text-align:right;font-size:12px;line-height:1.9}' +
        'h1{font-size:24px;color:' + theme.accent + ';margin:0 0 4px}h2{font-size:15px;margin:18px 0 8px;color:#333}' +
        '.meta{color:#666;border-bottom:1px solid #ddd;padding-bottom:10px}.photo{position:relative;width:100%;margin:16px auto;text-align:center}' +
        '.photo img{display:block;width:100%;height:auto;max-height:520px;object-fit:contain}.overlay{position:absolute;inset:0;width:100%;height:100%}' +
        '.legend-wrap{display:flex;flex-wrap:wrap;gap:12px;margin:8px 0}.legend{display:flex;align-items:center;gap:6px;min-width:42%}.dot{display:inline-block;width:10px;height:10px;border-radius:50%}' +
        '.note{background:#f3f1eb;border-right:4px solid ' + theme.accent + ';padding:10px;margin-top:16px}.small{font-size:10px;color:#666;margin-top:18px}' +
        '</style></head><body><h1>گزارش ثبت و ترسیم کف دست</h1><div class="meta">تاریخ تهیه: ' + dateText + ' | فضای کاری: ' + handLabel + ' | نسخه برنامه: ۰٫۱۳٫۲</div>' +
        '<h2>تصویر و خطوط ثبت‌شده</h2><div class="photo"><img src="data:image/jpeg;base64,' + base64 + '"/><svg class="overlay" viewBox="0 0 1000 1250" preserveAspectRatio="none">' + '<g transform="scale(1.953125 2.44140625)">' + autoSvg + '</g>' + svgLines + '</svg></div>' +
        '<h2>راهنمای خطوط</h2><div class="legend-wrap">' + legend + '</div>' + (autoPaths ? '<p>لایه تشخیص خودکار سه خط قلب، سر و زندگی نیز در تصویر نمایش داده شده است. این خروجی احتمالی است و باید بازبینی شود. خط سرنوشت در این نسخه فقط در صورت ترسیم دستی در گزارش ثبت می‌شود.</p>' : '') + '<h2>برداشت‌های سنتی (فرهنگی و سرگرمی)</h2>' + pdfInterpretations +
        '<h2>مقایسه تعداد ترسیم‌های دو دست</h2>' + pdfComparison +
        '<p>تعداد کل خطوط ترسیم‌شده: ' + annotations.length + '</p>' +
        '<div class="note"><strong>یادآوری مهم:</strong> این گزارش صرفاً برای ثبت تصویر و ترسیم دستی و آشنایی فرهنگی و سرگرمی تهیه شده است. کف‌بینی روش علمی اثبات‌شده‌ای برای شناخت شخصیت، پیش‌بینی آینده یا تشخیص سلامت نیست. هیچ نتیجه قطعی یا پزشکی از خطوط دست قابل استنتاج نیست.</div>' +
        '<div class="small">طراحی و ایده‌پردازی: Mehdi Fatahi<br/>تصویر و گزارش در فضای داخلی همین دستگاه تهیه می‌شوند. برنامه تصویر را خودکار به سرور ارسال نمی‌کند.</div></body></html>';
      const generated = await Print.printToFileAsync({ html, width: 595, height: 842, margins: { top: 36, right: 36, bottom: 36, left: 36 } });
      if (!generated?.uri) throw new Error("ساخت فایل PDF ناموفق بود.");
      const directory = FileSystem.documentDirectory;
      if (!directory) throw new Error("فضای ذخیره‌سازی در دسترس نیست.");
      const savedUri = directory + "PalmReport-" + Date.now() + ".pdf";
      await FileSystem.copyAsync({ from: generated.uri, to: savedUri });
      await FileSystem.deleteAsync(generated.uri, { idempotent: true }).catch(() => undefined);
      setPdfMessage("گزارش PDF با موفقیت در فضای داخلی برنامه ذخیره شد.");
      try {
        const available = await Sharing.isAvailableAsync();
        if (available) {
          await Sharing.shareAsync(savedUri, {
            mimeType: "application/pdf",
            dialogTitle: "گزارش رازهای کف دست"
          });
          setPdfMessage("گزارش PDF ذخیره شد. در صورت تمایل آن را از منوی اشتراک‌گذاری ارسال کنید.");
        } else {
          setPdfMessage("گزارش PDF ذخیره شد؛ قابلیت اشتراک‌گذاری در این دستگاه در دسترس نیست.");
        }
      } catch {
        setPdfMessage("گزارش PDF ساخته و ذخیره شد، اما منوی اشتراک‌گذاری باز نشد. فایل در فضای داخلی برنامه باقی است.");
      }
    } catch (error) {
      setPdfMessage("ساخت یا ذخیره گزارش PDF انجام نشد. فضای خالی دستگاه و دسترسی فایل را بررسی کنید.");
    } finally {
      setPdfBusy(false);
    }
  };

  const card = (title: string, body: string) => (
    <View style={[styles.card, { backgroundColor: theme.panel }]}>
      <Text style={[styles.cardTitle, { color: theme.accent }]}>{title}</Text>
      <Text style={[styles.body, { color: theme.text }]}>{body}</Text>
    </View>
  );

  const loadOnlineFateGuide = async () => {
    if (fateGuideLoading) return;
    setFateGuideLoading(true);
    setFateGuideError("");
    try {
      const response = await fetch("https://raw.githubusercontent.com/rah141rah-ship-it/Razhayekaf-Dast/ai-offline-line-detection/fate-line-guide-fa.json");
      if (!response.ok) throw new Error("دریافت راهنمای آنلاین ناموفق بود.");
      const data = await response.json();
      if (!data || !Array.isArray(data.sections) || !Array.isArray(data.sources)) {
        throw new Error("ساختار راهنمای دریافتی معتبر نیست.");
      }
      setFateGuide(data);
    } catch {
      setFateGuideError("اتصال برقرار نشد. اینترنت را بررسی کنید و دوباره تلاش کنید. عکس کف دست برای دریافت این راهنما ارسال نمی‌شود.");
    } finally {
      setFateGuideLoading(false);
    }
  };

  const currentLineColor = lineTypes.find(item => item.id === activeLine)?.color || theme.accent;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <StatusBar style={themeId === "ivory" ? "dark" : "light"} />
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={[styles.eyebrow, { color: theme.accent }]}>PALM INSIGHT • نسخه ۰٫۱۳٫۲</Text>
        <Text style={[styles.title, { color: theme.text }]}>رازهای کف دست</Text>
        <Text style={[styles.subtitle, { color: theme.text }]}>نگاهی فرهنگی و سرگرم‌کننده به نمادهای سنتی کف‌بینی</Text>

        <View style={styles.actionRow}><Pressable onPress={() => switchHand("right")} style={[styles.smallButton, { backgroundColor: activeHand === "right" ? theme.accent : theme.panel }]}><Text style={styles.body}>دست راست</Text></Pressable><Pressable onPress={() => switchHand("left")} style={[styles.smallButton, { backgroundColor: activeHand === "left" ? theme.accent : theme.panel }]}><Text style={styles.body}>دست چپ</Text></Pressable></View>
        <Text style={[styles.hint, { color: theme.text }]}>راست: {handCounts.right} خط ثبت‌شده • چپ: {handCounts.left} خط ثبت‌شده</Text>
        <View style={[styles.card, { backgroundColor: theme.panel }]}>
          <Text style={[styles.cardTitle, { color: theme.accent }]}>برداشت‌های سنتی خطوط دست فعال</Text>
          {lineTypes.map(item => <View key={item.id} style={{ gap: 4, marginBottom: 8 }}>
            <Text style={{ color: item.color, fontWeight: "700", textAlign: "right" }}>{item.name} • {lineCount(item.id)} مورد</Text>
            <Text style={[styles.body, { color: theme.text }]}>{traditionalMeanings[item.id]}</Text>
            <Pressable style={[styles.themeRow, { borderColor: item.color, backgroundColor: theme.bg }]} onPress={() => speak(item.name + ". " + traditionalMeanings[item.id])}>
              <Text style={{ color: theme.text }}>شنیدن توضیح این خط</Text><Text style={{ color: item.color }}>▶ پخش</Text>
            </Pressable>
          </View>)}
          <View style={styles.actionRow}>
            <Pressable style={[styles.smallButton, { backgroundColor: theme.accent }]} onPress={() => speak(lineTypes.map(item => item.name + ". " + traditionalMeanings[item.id]).join(". "))}><Text style={styles.smallButtonText}>شنیدن همه توضیحات</Text></Pressable>
            <Pressable style={[styles.smallButton, { backgroundColor: theme.bg }]} onPress={() => Speech.stop()}><Text style={[styles.body, { color: theme.text }]}>توقف صدا</Text></Pressable>
          </View>
          <Text style={[styles.hint, { color: theme.text }]}>این‌ها باورهای سنتی‌اند و تشخیص علمی یا پیش‌بینی آینده نیستند.</Text>
        </View>
        <View style={[styles.card, { backgroundColor: theme.panel }]}>
          <Text style={[styles.cardTitle, { color: theme.accent }]}>مقایسه تصویری دو دست</Text>
          <View style={styles.compareRow}>
            <View style={styles.compareColumn}>
              <Text style={[styles.compareTitle, { color: theme.text }]}>{activeHand === "right" ? "دست راست (فعال)" : "دست چپ (فعال)"}</Text>
              {handImage ? <View style={styles.compareImageFrame}><Image source={{ uri: handImage }} style={styles.compareImage} resizeMode="contain" /><Svg pointerEvents="none" style={StyleSheet.absoluteFill} viewBox="0 0 100 125" preserveAspectRatio="none">{annotations.map(line => { const info = lineTypes.find(item => item.id === line.type); return <Line key={line.id} x1={line.x1 * 100} y1={line.y1 * 125} x2={line.x2 * 100} y2={line.y2 * 125} stroke={info?.color || "#FFFFFF"} strokeWidth="1.8" strokeLinecap="round" />; })}</Svg></View> : <View style={[styles.compareImageFrame, styles.compareEmpty]}><Text style={[styles.hint, { color: theme.text }]}>تصویری ثبت نشده</Text></View>}
              <Text style={[styles.hint, { color: theme.text }]}>{annotations.length} خط ترسیم‌شده</Text>
            </View>
            <View style={styles.compareColumn}>
              <Text style={[styles.compareTitle, { color: theme.text }]}>{activeHand === "right" ? "دست چپ" : "دست راست"}</Text>
              {comparisonImage ? <View style={styles.compareImageFrame}><Image source={{ uri: comparisonImage }} style={styles.compareImage} resizeMode="contain" /><Svg pointerEvents="none" style={StyleSheet.absoluteFill} viewBox="0 0 100 125" preserveAspectRatio="none">{comparisonLines.map(line => { const info = lineTypes.find(item => item.id === line.type); return <Line key={line.id} x1={line.x1 * 100} y1={line.y1 * 125} x2={line.x2 * 100} y2={line.y2 * 125} stroke={info?.color || "#FFFFFF"} strokeWidth="1.8" strokeLinecap="round" />; })}</Svg></View> : <View style={[styles.compareImageFrame, styles.compareEmpty]}><Text style={[styles.hint, { color: theme.text }]}>تصویری ثبت نشده</Text></View>}
              <Text style={[styles.hint, { color: theme.text }]}>{comparisonLines.length} خط ترسیم‌شده</Text>
            </View>
          </View>
          {lineTypes.map(item => <Text key={item.id} style={[styles.body, { color: theme.text }]}>{item.name}: دست فعال {lineCount(item.id)} • دست مقابل {comparisonCounts[item.id]}</Text>)}
          <Text style={[styles.hint, { color: theme.text }]}>تصاویر و خطوط ثبت‌شده کنار هم نمایش داده می‌شوند. این مقایسه صرفاً بصری و برای ثبت شخصی است و مبنای تشخیص علمی یا پیش‌بینی نیست.</Text>
        </View>
        <View style={[styles.hero, { borderColor: theme.accent }]}>
          <Text style={[styles.heroMark, { color: theme.accent }]}>✧</Text>
          <Text style={[styles.heroTitle, { color: theme.text }]}>ثبت تصویر کف دست</Text>
          <Text style={[styles.body, { color: theme.text }]}>تصویر را با دوربین ثبت کنید یا از گالری انتخاب کنید. هنگام برش، قاب مربعی را طوری تنظیم کنید که تمام کف دست از چین مچ تا زیر انگشتان، نزدیک و واضح دیده شود. فایل فقط در همین دستگاه ذخیره می‌شود و به سرور ارسال نمی‌شود. نور یکنواخت، دست ثابت و پس‌زمینه ساده به تشخیص بهتر کمک می‌کند.</Text>
          <View style={styles.actionRow}>
            <Pressable style={[styles.smallButton, { backgroundColor: theme.accent }]} onPress={() => selectHandImage(true)} disabled={imageBusy}>
              <Text style={styles.smallButtonText}>باز کردن دوربین</Text>
            </Pressable>
            <Pressable style={[styles.smallButton, { backgroundColor: theme.accent }]} onPress={() => selectHandImage(false)} disabled={imageBusy}>
              <Text style={styles.smallButtonText}>انتخاب از گالری</Text>
            </Pressable>
          </View>
          {imageBusy && <ActivityIndicator color={theme.accent} />}
          {handImage && <View style={{ width: "100%", gap: 8 }}>
            <Pressable onPress={runAutoDetection} disabled={aiBusy} style={[styles.primary, { backgroundColor: theme.accent, opacity: aiBusy ? 0.6 : 1 }]}>
              <Text style={styles.smallButtonText}>{aiBusy ? "در حال تحلیل تصویر..." : "تشخیص خودکار سه خط اصلی"}</Text>
            </Pressable>
            {aiBusy && <View style={{ gap: 4 }}><ActivityIndicator color={theme.accent} /><Text style={[styles.hint, { color: theme.text, textAlign: "center" }]}>{aiProgress > 0 ? "دریافت مدل: " + Math.round(aiProgress * 100) + "٪" : "در حال پردازش روی گوشی..."}</Text></View>}
            {!!aiMessage && <Text style={[styles.hint, { color: theme.text }]}>{aiMessage}</Text>}
            <Text style={[styles.hint, { color: theme.text }]}>برای نتیجه بهتر، تصویر باید نمای نزدیک و تقریباً مربعی از خود کف دست باشد، نه عکس دور از کل دست و محیط. مدل فقط سه خط قلب، سر و زندگی را به‌صورت احتمالی جدا می‌کند؛ خط سرنوشت در این نسخه خودکار تشخیص داده نمی‌شود. برای ثبت آن، ابزار «خط سرنوشت» را از بخش ترسیم انتخاب و مسیرش را دستی رسم کنید. دریافت اولیه مدل ۱۱٬۲۸۴٬۷۲۰ بایت است. پس از دریافت، پردازش آفلاین انجام می‌شود و عکس از گوشی خارج نمی‌شود.</Text>
            {autoPaths && <Pressable onPress={() => setAutoPaths(null)} style={[styles.smallButton, { backgroundColor: theme.panel, borderWidth: 1, borderColor: theme.accent }]}><Text style={[styles.body, { color: theme.text }]}>پاک‌کردن لایه تشخیص خودکار</Text></Pressable>}
          </View>}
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
                    {autoPaths && <>
                      <Path d={autoPaths.heart} transform={`scale(${imageBox.width * zoom / 512},${imageBox.height * zoom / 512})`} fill="none" stroke="#F07878" strokeWidth="2.8" strokeLinecap="round" />
                      <Path d={autoPaths.head} transform={`scale(${imageBox.width * zoom / 512},${imageBox.height * zoom / 512})`} fill="none" stroke="#75B9F2" strokeWidth="2.8" strokeLinecap="round" />
                      <Path d={autoPaths.life} transform={`scale(${imageBox.width * zoom / 512},${imageBox.height * zoom / 512})`} fill="none" stroke="#73D49A" strokeWidth="2.8" strokeLinecap="round" />
                    </>}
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
              <Pressable disabled={pdfBusy} style={[styles.primary, { backgroundColor: theme.accent, opacity: pdfBusy ? 0.6 : 1 }]} onPress={createPdfReport}>
                <Text style={styles.primaryText}>{pdfBusy ? "در حال تهیه گزارش..." : "ساخت و اشتراک گزارش PDF"}</Text>
              </Pressable>
              {!!pdfMessage && <Text style={[styles.hint, { color: theme.text }]}>{pdfMessage}</Text>}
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
        <View style={[styles.card, { backgroundColor: theme.panel, borderWidth: 1, borderColor: theme.accent }]}>
          <Text style={[styles.cardTitle, { color: theme.accent }]}>راهنمای آنلاین خط سرنوشت</Text>
          <Text style={[styles.body, { color: theme.text }]}>شرح مسیرهای رایج، نقطه آغاز، شکستگی‌ها و شاخه‌های خط سرنوشت بر پایه نوشته‌های تاریخی کف‌بینی. این بخش فقط متن آموزشی دریافت می‌کند و هیچ تصویری از دست شما بارگذاری نمی‌شود.</Text>
          <Pressable onPress={loadOnlineFateGuide} disabled={fateGuideLoading} style={[styles.primary, { backgroundColor: theme.accent, opacity: fateGuideLoading ? 0.65 : 1 }]}>
            <Text style={styles.smallButtonText}>{fateGuideLoading ? "در حال دریافت راهنما..." : fateGuide ? "به‌روزرسانی راهنمای آنلاین" : "دریافت و نمایش راهنمای آنلاین"}</Text>
          </Pressable>
          {fateGuideLoading && <ActivityIndicator color={theme.accent} />}
          {!!fateGuideError && <Text style={[styles.hint, { color: theme.text }]}>{fateGuideError}</Text>}
          {fateGuide && <View style={{ gap: 12, marginTop: 6 }}>
            <Text style={[styles.cardTitle, { color: theme.accent }]}>{fateGuide.title}</Text>
            <Text style={[styles.hint, { color: theme.text }]}>{fateGuide.subtitle}</Text>
            <Text style={[styles.body, { color: theme.text }]}>{fateGuide.intro}</Text>
            {fateGuide.sections.map((section: { title: string; body: string }, index: number) => (
              <View key={String(index)} style={{ borderTopWidth: 1, borderTopColor: theme.accent + "55", paddingTop: 9, gap: 5 }}>
                <Text style={{ color: theme.accent, fontWeight: "700", textAlign: "right" }}>{section.title}</Text>
                <Text style={[styles.body, { color: theme.text }]}>{section.body}</Text>
              </View>
            ))}
            <View style={{ backgroundColor: theme.bg, padding: 10, borderRadius: 12, gap: 6 }}>
              <Text style={{ color: theme.accent, fontWeight: "700" }}>یادآوری علمی</Text>
              <Text style={[styles.hint, { color: theme.text }]}>{fateGuide.disclaimer}</Text>
            </View>
            <Text style={{ color: theme.accent, fontWeight: "700" }}>منابع تاریخی برای مطالعه بیشتر</Text>
            {fateGuide.sources.map((source: { title: string; description: string; url: string }, index: number) => (
              <Pressable key={String(index)} onPress={() => Linking.openURL(source.url).catch(() => setFateGuideError("بازکردن پیوند منبع ممکن نشد."))} style={{ gap: 3 }}>
                <Text style={{ color: theme.accent, textDecorationLine: "underline", textAlign: "right" }}>{source.title}</Text>
                <Text style={[styles.hint, { color: theme.text }]}>{source.description}</Text>
              </Pressable>
            ))}
          </View>}
        </View>

        <View style={[styles.card, { backgroundColor: theme.panel }]}>
          <Pressable onPress={() => setLibraryOpen(!libraryOpen)} style={{ gap: 6 }}>
            <Text style={[styles.cardTitle, { color: theme.accent }]}>دانشنامه سنت‌های هندی و بودایی</Text>
            <Text style={[styles.body, { color: theme.text }]}>مروری مستند بر سامودریکا شاسترا، رِخا شاسترا، متون کهن و مودراهای بودایی؛ همراه با تفکیک تاریخ از تفسیرهای امروزی. محتوای دانشنامه به‌تدریج تکمیل می‌شود.</Text>
            <Text style={{ color: theme.accent, fontWeight: "700" }}>{libraryOpen ? "بستن دانشنامه ▲" : "مطالعه منابع و مدخل‌ها ▼"}</Text>
          </Pressable>
          {libraryOpen && (
            <View style={{ gap: 12, marginTop: 8 }}>
              {palmistryTopics.map(topic => (
                <View key={topic.id} style={{ borderTopWidth: 1, borderTopColor: theme.accent + "66", paddingTop: 10, gap: 7 }}>
                  <Pressable onPress={() => setLibraryExpanded(libraryExpanded === topic.id ? null : topic.id)}>
                    <Text style={{ color: theme.accent, fontWeight: "700", fontSize: 15, textAlign: "right" }}>{topic.title}</Text>
                    <Text style={{ color: theme.text, opacity: 0.72, fontSize: 11, textAlign: "right" }}>{topic.tradition}</Text>
                    <Text style={[styles.body, { color: theme.text }]}>{topic.summary}</Text>
                    <Text style={{ color: theme.accent, textAlign: "right", fontSize: 12 }}>{libraryExpanded === topic.id ? "جمع‌کردن توضیحات ▲" : "ادامه توضیحات ▼"}</Text>
                  </Pressable>
                  {libraryExpanded === topic.id && (
                    <View style={{ gap: 8 }}>
                      {topic.id === "panilekha-lines" && (
                        <View style={{ backgroundColor: theme.bg, borderRadius: 14, padding: 10, gap: 8 }}>
                          <Text style={{ color: theme.accent, fontWeight: "700", textAlign: "center" }}>طرح شماتیک تاریخی Pāṇilekhā</Text>
                          <Svg viewBox="0 0 300 330" width="100%" height={290}>
                            <Path d="M91 310 L88 260 C72 243 61 218 55 190 L40 128 C36 111 49 99 62 108 L82 154 L73 72 C71 54 88 45 101 60 L116 137 L115 43 C115 24 135 20 144 39 L150 139 L168 58 C173 40 192 43 195 62 L194 157 L215 104 C222 87 241 95 239 114 L224 191 C218 224 200 249 185 265 L183 310 Z" fill="#D9B58D" stroke="#9B744F" strokeWidth={3} strokeLinejoin="round" />
                            <Path d="M108 292 C127 255 145 213 151 170 C155 145 157 122 158 98" fill="none" stroke="#D6A84F" strokeWidth={5} strokeLinecap="round" />
                            <Path d="M105 278 C135 260 164 245 194 240" fill="none" stroke="#5CA9D6" strokeWidth={4} strokeLinecap="round" />
                            <Path d="M216 184 C187 166 153 158 116 164 C96 167 81 173 69 180" fill="none" stroke="#C75D62" strokeWidth={4} strokeLinecap="round" />
                            <Path d="M113 222 C137 207 163 199 190 196" fill="none" stroke="#9A79C9" strokeWidth={4} strokeLinecap="round" />
                            <SvgText x="163" y="88" fill="#D6A84F" fontSize="10">رو به بالا</SvgText>
                            <SvgText x="195" y="258" fill="#5CA9D6" fontSize="10">دانش</SvgText>
                            <SvgText x="28" y="193" fill="#C75D62" fontSize="10">طول عمر</SvgText>
                            <SvgText x="193" y="190" fill="#9A79C9" fontSize="10">میانی</SvgText>
                          </Svg>
                          <Text style={{ color: theme.text, fontSize: 11, lineHeight: 18, textAlign: "right" }}>بازطراحی آموزشی و ساده‌شده بر پایه توصیف بندهای ۲ تا ۶ و نمودارهای پیوست مقاله؛ این تصویر بازسازی یک نسخه خطی مشخص نیست.</Text>
                          <Text style={{ color: theme.accent, fontSize: 11, textAlign: "right" }}>منبع: Kenneth G. Zysk (2025)، شکل‌های ۱ تا ۴، پیوست دوم؛ نمونه‌های تاریخی از سده هجدهم میلادی به بعد.</Text>
                        </View>
                      )}
                      <Text style={[styles.body, { color: theme.text }]}>{topic.detail}</Text>
                      <Text style={[styles.hint, { color: theme.text }]}>{topic.historicalNote}</Text>
                      <Pressable onPress={() => speak(topic.title + ". " + topic.detail)} style={{ alignSelf: "flex-end", paddingVertical: 5 }}>
                        <Text style={{ color: theme.accent, fontWeight: "700" }}>▶ شنیدن توضیحات</Text>
                      </Pressable>
                      <Text style={[styles.hint, { color: theme.text }]}>منابع: {topic.sourceIds.map(id => palmistrySources.find(source => source.id === id)?.author || id).join("، ")}</Text>
                    </View>
                  )}
                </View>
              ))}
              <Text style={[styles.cardTitle, { color: theme.accent, marginTop: 8 }]}>کتاب‌نامه و منابع پژوهشی</Text>
              {palmistrySources.map(source => (
                <View key={source.id} style={{ gap: 3, paddingVertical: 5 }}>
                  <Text style={{ color: theme.text, fontWeight: "700", textAlign: "right" }}>{source.title}</Text>
                  <Text style={[styles.hint, { color: theme.text }]}>{source.author} • {source.year}</Text>
                  <Text style={[styles.hint, { color: theme.text }]}>{source.note}</Text>
                  <Pressable onPress={() => Linking.openURL(source.url)} style={{ paddingVertical: 4 }}><Text style={{ color: theme.accent, fontSize: 11, textAlign: "right", textDecorationLine: "underline" }}>باز کردن منبع پژوهشی ↗</Text></Pressable>
                </View>
              ))}
              <Text style={[styles.hint, { color: theme.text }]}>مطالب این دانشنامه خلاصه و بازنویسی آموزشی‌اند؛ ترجمه کامل یا جایگزین متن اصلی نیستند. تعبیرهای کف‌بینی پشتوانه علمی برای پیش‌بینی قطعی شخصیت، آینده یا سلامت ندارند.</Text>
            </View>
          )}
        </View>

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
              <Switch value={speechOn} onValueChange={value => {
                setSpeechOn(value);
                AsyncStorage.setItem("speech-enabled", String(value)).catch(() => undefined);
              }} />
            </View>
            <View style={styles.switchRow}><Text style={[styles.body, { color: theme.text }]}>سرعت گفتار: {speechRate.toFixed(2)}</Text><View style={styles.actionRow}>
              <Pressable style={[styles.smallButton, { backgroundColor: theme.bg }]} onPress={() => { const v = Math.max(0.55, Number((speechRate - 0.05).toFixed(2))); setSpeechRate(v); AsyncStorage.setItem("speech-rate", String(v)); }}><Text style={[styles.body, { color: theme.text }]}>−</Text></Pressable>
              <Pressable style={[styles.smallButton, { backgroundColor: theme.bg }]} onPress={() => { const v = Math.min(1.05, Number((speechRate + 0.05).toFixed(2))); setSpeechRate(v); AsyncStorage.setItem("speech-rate", String(v)); }}><Text style={[styles.body, { color: theme.text }]}>+</Text></Pressable></View></View>
            <View style={styles.switchRow}><Text style={[styles.body, { color: theme.text }]}>زیر و بمی صدا: {speechPitch.toFixed(2)}</Text><View style={styles.actionRow}>
              <Pressable style={[styles.smallButton, { backgroundColor: theme.bg }]} onPress={() => { const v = Math.max(0.65, Number((speechPitch - 0.05).toFixed(2))); setSpeechPitch(v); AsyncStorage.setItem("speech-pitch", String(v)); }}><Text style={[styles.body, { color: theme.text }]}>−</Text></Pressable>
              <Pressable style={[styles.smallButton, { backgroundColor: theme.bg }]} onPress={() => { const v = Math.min(1.15, Number((speechPitch + 0.05).toFixed(2))); setSpeechPitch(v); AsyncStorage.setItem("speech-pitch", String(v)); }}><Text style={[styles.body, { color: theme.text }]}>+</Text></Pressable></View></View>
            <Text style={[styles.hint, { color: theme.text }]}>صداهای فارسی موجود روی دستگاه:</Text>
            {speechVoices.length === 0 && <Text style={[styles.hint, { color: theme.text }]}>موتور گفتار گوشی صدای فارسی قابل انتخابی گزارش نکرد. زبان و موتور گفتار فارسی را در تنظیمات Android بررسی کنید.</Text>}
            {speechVoices.map((voice: any) => <Pressable key={voice.identifier} onPress={() => { setSelectedVoice(voice.identifier); AsyncStorage.setItem("speech-voice", voice.identifier); }} style={[styles.themeRow, { borderColor: theme.accent, backgroundColor: theme.bg }]}><Text style={{ color: theme.text, flex: 1 }}>{voice.name || voice.identifier} ({voice.language})</Text><Text style={{ color: theme.accent }}>{selectedVoice === voice.identifier ? "✓ انتخاب شده" : "انتخاب"}</Text></Pressable>)}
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
        <Text style={[styles.footer, { color: theme.text }]}>نسخه ۰٫۱۳٫۲ • تشخیص خودکار آفلاین و مقایسه تصویری</Text>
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
  compareRow: { flexDirection: "row", gap: 10, width: "100%" },
  compareColumn: { flex: 1, minWidth: 0, gap: 6, alignItems: "center" },
  compareTitle: { fontSize: 12, fontWeight: "700", textAlign: "center" },
  compareImageFrame: { width: "100%", aspectRatio: 4 / 5, borderRadius: 10, overflow: "hidden", backgroundColor: "#00000022", position: "relative" },
  compareImage: { width: "100%", height: "100%" },
  compareEmpty: { alignItems: "center", justifyContent: "center", padding: 6 },
  hint: { opacity: 0.78, fontSize: 13, textAlign: "center", lineHeight: 22 },
  error: { color: "#FF7777", fontSize: 13, textAlign: "center" },
  themeRow: { borderWidth: 1, borderRadius: 12, padding: 13, marginTop: 8, flexDirection: "row", justifyContent: "space-between" },
  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 12 },
  link: { fontWeight: "700", paddingTop: 10 },
  toolGrid: { width: "100%", flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center" },
  toolButton: { borderWidth: 1.5, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12, minWidth: "46%", alignItems: "center" },
  footer: { textAlign: "center", fontSize: 11, opacity: 0.65, lineHeight: 20 }
});
