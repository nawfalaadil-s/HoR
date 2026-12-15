import { Capacitor } from "@capacitor/core";
import { Camera, CameraResultType, CameraSource } from "@capacitor/camera";

export function isNativeCameraAvailable(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

/**
 * Prompt user to take a photo or choose from library using native Android Camera / Photo Picker,
 * returning a standard browser `File` object compatible with existing upload & crop pipelines.
 */
export async function pickNativeImageFile(filePrefix = "hor-upload"): Promise<File | null> {
  if (!isNativeCameraAvailable()) return null;

  const perm = await Camera.requestPermissions({ permissions: ["camera", "photos"] });
  if (perm.camera === "denied" && perm.photos === "denied") {
    throw new Error("Camera or photo library permission is required to upload images.");
  }

  const photo = await Camera.getPhoto({
    quality: 90,
    allowEditing: false,
    resultType: CameraResultType.Uri,
    source: CameraSource.Prompt,
    width: 1600,
    height: 1600,
  });

  if (!photo.webPath) return null;

  const response = await fetch(photo.webPath);
  const blob = await response.blob();
  const ext = photo.format === "png" ? "png" : photo.format === "webp" ? "webp" : "jpg";
  const mimeType =
    blob.type && blob.type.startsWith("image/")
      ? blob.type
      : ext === "png"
        ? "image/png"
        : ext === "webp"
          ? "image/webp"
          : "image/jpeg";

  return new File([blob], `${filePrefix}-${Date.now()}.${ext}`, { type: mimeType });
}
