import { Platform } from 'react-native';
import ReactNativeBlobUtil from 'react-native-blob-util';
import Share from 'react-native-share';
import { apiClient } from '../api';
import { secureStorage } from '../storage/secureStorage';
import { popup } from '../store/popupStore';

export async function openPurchaseReceiptPdf(params: {
  entryId: string;
  entryNumber?: string;
  shareOnly?: boolean;
}): Promise<void> {
  const { entryId, entryNumber, shareOnly = false } = params;
  const baseUrl = (apiClient.defaults.baseURL || '').replace(/\/+$/, '');
  const pdfUrl = `${baseUrl}/inventory/stock-entries/${entryId}/pdf`;
  const tokens = await secureStorage.getTokens();
  const safeName = (entryNumber || entryId).replace(/[^a-zA-Z0-9_-]/g, '_');
  const fileName = `Purchase_Receipt_${safeName}.pdf`;
  const destPath = `${ReactNativeBlobUtil.fs.dirs.CacheDir}/${fileName}`;

  try {
    const res = await ReactNativeBlobUtil.config({
      fileCache: true,
      path: destPath,
    }).fetch('GET', pdfUrl, {
      ...(tokens?.accessToken
        ? { Authorization: `Bearer ${tokens.accessToken}` }
        : {}),
    });

    const status = res.info().status;
    if (status < 200 || status >= 300) {
      throw new Error(`Failed to load purchase receipt PDF (HTTP ${status})`);
    }

    const filePath = res.path() || destPath;

    if (shareOnly) {
      await Share.open({
        title: `Purchase Receipt ${entryNumber || ''}`.trim(),
        url: `file://${filePath}`,
        type: 'application/pdf',
        filename: fileName,
        failOnCancel: false,
      });
      return;
    }

    try {
      if (Platform.OS === 'android') {
        await ReactNativeBlobUtil.android.actionViewIntent(
          filePath,
          'application/pdf',
        );
      } else {
        await ReactNativeBlobUtil.ios.openDocument(filePath);
      }
    } catch {
      await Share.open({
        title: `Purchase Receipt ${entryNumber || ''}`.trim(),
        url: `file://${filePath}`,
        type: 'application/pdf',
        filename: fileName,
        failOnCancel: false,
      });
    }
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : 'Unable to open purchase receipt PDF.';
    popup.error('PDF Error', msg);
  }
}
