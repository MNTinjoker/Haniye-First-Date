/**
 * Haniyeh first-date invitation storage.
 *
 * Bind this Apps Script project to the Google Sheet that should receive choices:
 * Google Sheet > Extensions > Apps Script.
 * Deploy it as a Web App (Execute as: Me; Who has access: Anyone).
 *
 * If this is a standalone Apps Script project instead, set the Script Property
 * SPREADSHEET_ID to the target spreadsheet ID before deploying.
 */

const SHEET_NAME = 'دعوت هانیه';

const MENU_OPTIONS = {
  restaurant: {
    pasta: 'پاستا آلفردو',
    pizza: 'پیتزا',
    burger: 'برگر',
    kebab: 'کباب',
    sushi: 'سوشی',
    steak: 'استیک'
  },
  cafe: {
    latte: 'لاته',
    'iced-latte': 'آیس لاته',
    cappuccino: 'کاپوچینو',
    mocha: 'موکا',
    'hot-chocolate': 'هات چاکلت',
    'masala-tea': 'چای ماسالا'
  }
};

const HEADERS = [
  'زمان ثبت',
  'نام',
  'نوع قرار',
  'انتخاب',
  'تاریخ شمسی',
  'ساعت',
  'صفحه'
];

/** Health check for the deployed web app. */
function doGet() {
  return jsonOutput({
    ok: true,
    service: 'Haniyeh invitation storage',
    message: 'Google Sheets endpoint is ready.'
  });
}

/** Accept one invitation choice and append it to the Google Sheet. */
function doPost(e) {
  let lock;
  try {
    const raw = e && e.postData && e.postData.contents;
    if (!raw) throw new Error('درخواست خالی است.');

    const payload = JSON.parse(raw);
    const record = validatePayload(payload);

    lock = LockService.getScriptLock();
    lock.waitLock(10000);

    const sheet = getResponseSheet();
    sheet.appendRow([
      new Date(),
      'هانیه',
      record.placeType === 'cafe' ? 'کافه' : 'رستوران',
      record.choiceLabel,
      record.dateJalali,
      record.time,
      record.pageUrl
    ]);

    return jsonOutput({ ok: true, message: 'انتخاب هانیه ذخیره شد.' });
  } catch (error) {
    console.error(error);
    return jsonOutput({
      ok: false,
      message: String(error && error.message ? error.message : error)
    });
  } finally {
    if (lock && lock.hasLock()) lock.releaseLock();
  }
}

/** Validate all client-provided values against the invitation's fixed options. */
function validatePayload(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('ساختار اطلاعات معتبر نیست.');
  }

  const placeType = String(payload.placeType || '');
  if (placeType !== 'cafe' && placeType !== 'restaurant') {
    throw new Error('نوع قرار معتبر نیست.');
  }

  const choiceKey = String(payload.choiceKey || '');
  const choiceLabel = MENU_OPTIONS[placeType][choiceKey];
  if (!choiceLabel) {
    throw new Error('انتخاب غذا یا نوشیدنی معتبر نیست.');
  }

  const dateJalali = String(payload.dateJalali || '');
  const dateMatch = /^(14\d{2})\/(0[1-9]|1[0-2])\/(0[1-9]|[12]\d|3[01])$/.exec(dateJalali);
  if (!dateMatch) {
    throw new Error('تاریخ شمسی معتبر نیست.');
  }

  const time = String(payload.time || '');
  if (!/^(1[2-9]|2[0-2]):(00|30)$/.test(time)) {
    throw new Error('ساعت انتخابی معتبر نیست.');
  }

  const pageUrl = String(payload.pageUrl || '').slice(0, 500);
  return {
    placeType: placeType,
    choiceLabel: choiceLabel,
    dateJalali: dateJalali,
    time: time,
    pageUrl: safeCellText(pageUrl)
  };
}

/** Return the active bound spreadsheet, or the configured standalone spreadsheet. */
function getSpreadsheet() {
  // A deployed web app may not have an "active" spreadsheet UI context.
  // Persist the target spreadsheet ID during setup and always use it first.
  const spreadsheetId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (spreadsheetId) return SpreadsheetApp.openById(spreadsheetId);

  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) return active;

  throw new Error(
    'شناسه Google Sheet تنظیم نشده است. ابتدا تابع setupHaniyehSheet را از داخل شیت اجرا کن.'
  );
}

/** Create the destination tab and headers when they do not exist. */
function getResponseSheet() {
  const spreadsheet = getSpreadsheet();
  let sheet = spreadsheet.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = spreadsheet.insertSheet(SHEET_NAME);
  }

  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
  }

  return sheet;
}

/** Prevent untrusted strings from being interpreted as spreadsheet formulas. */
function safeCellText(value) {
  const text = String(value || '').slice(0, 500);
  return /^[=+@\-]/.test(text) ? "'" + text : text;
}

/** Build a ContentService response. */
function jsonOutput(value) {
  return ContentService
    .createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}

/** Optional manual setup function: run once from the Apps Script editor. */
function setupHaniyehSheet() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) {
    throw new Error('این تابع را از پروژه Apps Script که از داخل Google Sheet باز کرده‌ای اجرا کن.');
  }

  PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', spreadsheet.getId());
  const sheet = getResponseSheet();
  return spreadsheet.getUrl();
}
