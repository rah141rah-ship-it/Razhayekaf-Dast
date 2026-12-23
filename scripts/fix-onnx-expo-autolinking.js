const fs = require("node:fs");
const path = require("node:path");

const packageDir = path.join(__dirname, "..", "node_modules", "onnxruntime-react-native");
const markerFile = path.join(packageDir, "unimodule.json");

if (!fs.existsSync(packageDir)) {
  throw new Error("onnxruntime-react-native is not installed; cannot apply Expo autolinking compatibility fix.");
}

if (fs.existsSync(markerFile)) {
  fs.rmSync(markerFile);
  console.log("Applied ONNX Runtime Expo autolinking compatibility fix.");
} else {
  console.log("ONNX Runtime Expo autolinking compatibility fix already present.");
}
