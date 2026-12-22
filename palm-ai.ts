import type * as ort from "onnxruntime-react-native";
import * as FileSystem from "expo-file-system/legacy";
import { manipulateAsync, FlipType, SaveFormat } from "expo-image-manipulator";
import { decode as decodeBase64 } from "base64-arraybuffer";

const MODEL_URL = "https://raw.githubusercontent.com/samuelwbarber/palm-line-reader/bc48939f4deee6d8ff842bfde499396dab9c4830/models/student_fp16.onnx";
const MODEL_FILE = "palm-lines-student-fp16.onnx";
const MODEL_SIZE = 11284720;
const SIZE = 512;
const PIXELS = SIZE * SIZE;

type JpegDecoder = { decode: (data: Uint8Array, options: { useTArray: boolean }) => { data: Uint8Array; width: number; height: number } };
const jpeg = require("jpeg-js") as JpegDecoder;

export type AutoPalmPaths = {
  heart: string;
  head: string;
  life: string;
};

let sessionPromise: Promise<ort.InferenceSession> | null = null;

async function ensureModel(onProgress?: (progress: number) => void): Promise<string> {
  const directory = FileSystem.documentDirectory;
  if (!directory) throw new Error("فضای ذخیره مدل در دسترس نیست.");
  const modelUri = directory + MODEL_FILE;
  let info = await FileSystem.getInfoAsync(modelUri, { size: true });

  if (!info.exists || info.size !== MODEL_SIZE) {
    if (info.exists) await FileSystem.deleteAsync(modelUri, { idempotent: true });
    const task = FileSystem.createDownloadResumable(
      MODEL_URL,
      modelUri,
      {},
      progress => {
        const total = progress.totalBytesExpectedToWrite;
        if (total > 0) onProgress?.(Math.max(0, Math.min(1, progress.totalBytesWritten / total)));
      }
    );
    const result = await task.downloadAsync();
    if (!result || result.status < 200 || result.status >= 300) {
      await FileSystem.deleteAsync(modelUri, { idempotent: true }).catch(() => undefined);
      throw new Error("دریافت مدل تشخیص کامل نشد. اتصال اینترنت را بررسی کنید.");
    }
    info = await FileSystem.getInfoAsync(modelUri, { size: true });
    if (!info.exists || info.size !== MODEL_SIZE) {
      await FileSystem.deleteAsync(modelUri, { idempotent: true }).catch(() => undefined);
      throw new Error("اندازه فایل مدل معتبر نیست؛ دریافت دوباره لازم است.");
    }
  }
  onProgress?.(1);
  return modelUri;
}

async function getSession(modelUri: string): Promise<ort.InferenceSession> {
  if (!sessionPromise) {
    // Load the native ONNX module only when the user explicitly starts AI detection.
    // This keeps the main application startup independent from the optional AI runtime.
    const runtime = await import("onnxruntime-react-native");
    sessionPromise = runtime.InferenceSession.create(modelUri);
  }
  try {
    return await sessionPromise;
  } catch (error) {
    sessionPromise = null;
    throw error;
  }
}

function createPaths(mask: Uint8Array): AutoPalmPaths {
  const paths = ["", "", ""];
  for (let classId = 1; classId <= 3; classId++) {
    const commands: string[] = [];
    for (let y = 0; y < SIZE; y++) {
      const row = y * SIZE;
      let start = -1;
      for (let x = 0; x <= SIZE; x++) {
        const matches = x < SIZE && mask[row + x] === classId;
        if (matches && start < 0) start = x;
        if (!matches && start >= 0) {
          const length = x - start;
          if (length >= 2) commands.push("M" + start + " " + y + "h" + length);
          start = -1;
        }
      }
    }
    paths[classId - 1] = commands.join(" ");
  }
  return { heart: paths[0], head: paths[1], life: paths[2] };
}

export async function detectPalmLines(
  imageUri: string,
  hand: "right" | "left",
  onProgress?: (progress: number) => void
): Promise<AutoPalmPaths> {
  const modelUri = await ensureModel(onProgress);
  const session = await getSession(modelUri);

  // The reference model expects a square 512x512 RGB crop. Right hands are
  // mirrored for inference, then the predicted mask is unmirrored for display.
  const actions: any[] = [];
  if (hand === "right") actions.push({ flip: FlipType.Horizontal });
  actions.push({ resize: { width: SIZE, height: SIZE } });

  const prepared = await manipulateAsync(imageUri, actions, {
    compress: 0.94,
    format: SaveFormat.JPEG,
    base64: true
  });
  if (!prepared.base64) throw new Error("آماده‌سازی تصویر برای پردازش انجام نشد.");

  const jpegBytes = new Uint8Array(decodeBase64(prepared.base64));
  const decoded = jpeg.decode(jpegBytes, { useTArray: true });
  if (decoded.width !== SIZE || decoded.height !== SIZE || decoded.data.length < PIXELS * 4) {
    throw new Error("ابعاد تصویر آماده‌شده معتبر نیست.");
  }

  const plane = PIXELS;
  const inputData = new Float32Array(3 * plane);
  const mean = [0.485, 0.456, 0.406];
  const std = [0.229, 0.224, 0.225];
  for (let i = 0, p = 0; i < plane; i++, p += 4) {
    inputData[i] = (decoded.data[p] / 255 - mean[0]) / std[0];
    inputData[plane + i] = (decoded.data[p + 1] / 255 - mean[1]) / std[1];
    inputData[2 * plane + i] = (decoded.data[p + 2] / 255 - mean[2]) / std[2];
  }

  const input = new ort.Tensor("float32", inputData, [1, 3, SIZE, SIZE]);
  const outputMap = await session.run({ [session.inputNames[0]]: input });
  const logits = outputMap[session.outputNames[0]]?.data as Float32Array | undefined;
  if (!logits || logits.length < 4 * plane) throw new Error("خروجی مدل تشخیص معتبر نیست.");

  const mask = new Uint8Array(plane);
  for (let i = 0; i < plane; i++) {
    let bestClass = 0;
    let bestValue = logits[i];
    for (let c = 1; c < 4; c++) {
      const value = logits[c * plane + i];
      if (value > bestValue) {
        bestValue = value;
        bestClass = c;
      }
    }
    mask[i] = bestClass;
  }

  if (hand === "right") {
    for (let y = 0; y < SIZE; y++) {
      const row = y * SIZE;
      for (let x = 0; x < SIZE / 2; x++) {
        const opposite = row + SIZE - 1 - x;
        const current = row + x;
        const value = mask[current];
        mask[current] = mask[opposite];
        mask[opposite] = value;
      }
    }
  }

  return createPaths(mask);
}
