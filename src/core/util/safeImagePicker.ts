import {
  launchCamera,
  launchImageLibrary,
  type CameraOptions,
  type ImageLibraryOptions,
  type ImagePickerResponse,
} from 'react-native-image-picker';

let isPickerActive = false;
let lastPickerFinishAt = 0;
const PICKER_COOLDOWN_MS = 400;

function canOpenPicker(): boolean {
  if (isPickerActive) return false;
  if (Date.now() - lastPickerFinishAt < PICKER_COOLDOWN_MS) return false;
  return true;
}

/**
 * Singleton-locked wrapper around launchImageLibrary that prevents Android
 * native crashes ("Reply already submitted" / duplicate picker activity) when
 * users tap the image selector multiple times rapidly.
 */
export async function safeLaunchImageLibrary(
  options: ImageLibraryOptions,
): Promise<ImagePickerResponse> {
  if (!canOpenPicker()) {
    return { didCancel: true };
  }
  isPickerActive = true;
  try {
    return await launchImageLibrary(options);
  } catch {
    return { didCancel: true };
  } finally {
    lastPickerFinishAt = Date.now();
    isPickerActive = false;
  }
}

/**
 * Singleton-locked wrapper around launchCamera that prevents duplicate native
 * camera activity launches on rapid multi-taps.
 */
export async function safeLaunchCamera(
  options: CameraOptions,
): Promise<ImagePickerResponse> {
  if (!canOpenPicker()) {
    return { didCancel: true };
  }
  isPickerActive = true;
  try {
    return await launchCamera(options);
  } catch {
    return { didCancel: true };
  } finally {
    lastPickerFinishAt = Date.now();
    isPickerActive = false;
  }
}
