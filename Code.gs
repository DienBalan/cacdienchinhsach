/**
 * HỆ THỐNG THỐNG KÊ CHÍNH SÁCH - XÃ THÁI MỸ
 * Backend Google Apps Script + Google Sheets
 *
 * Cài đặt:
 * 1. Tạo dự án Apps Script độc lập.
 * 2. Tạo Code.gs và Index.html, dán mã tương ứng.
 * 3. Chạy setupDatabase() một lần và cấp quyền.
 * 4. Xem nhật ký để lấy URL Google Sheets vừa tạo.
 * 5. Deploy > New deployment > Web app.
 */

const APP_CONFIG = {
  SPREADSHEET_ID_PROPERTY: 'THAI_MY_POLICY_SPREADSHEET_ID',
  SHEETS: {
    POLICIES: 'HoSoChinhSach',
    STAFF: 'NhanSu',
    HAMLETS: 'DanhMucAp',
    CATEGORIES: 'DanhMucDien',
    STATUSES: 'DanhMucTinhTrang',
    PAYMENT: 'DanhMucHinhThucNhan'
  }
};

const HEADERS = {
  HoSoChinhSach: [
    'ID', 'HoTen', 'CCCD', 'NgaySinh', 'GioiTinh', 'Ap', 'DienChinhSach',
    'HinhThucNhan', 'TinhTrang', 'Thang', 'Nam', 'SoTien', 'GhiChu',
    'NgayTao', 'NgayCapNhat'
  ],
  NhanSu: [
    'ID', 'HoTen', 'DonVi', 'ChucVu', 'Ap', 'SoDienThoai', 'Email',
    'TrangThai', 'NgayTao', 'NgayCapNhat'
  ],
  DanhMucAp: ['TenAp'],
  DanhMucDien: ['TenDien'],
  DanhMucTinhTrang: ['TenTinhTrang'],
  DanhMucHinhThucNhan: ['TenHinhThuc']
};

const DEFAULTS = {
  DanhMucAp: [],
  DanhMucDien: [
    'BB - Bệnh binh', 'Chưa phân loại', 'XN - Quyết định 142',
    'QT - Thương binh loại B', 'TT - Tuất từ trần',
    'KH - Người HĐKC bị nhiễm CĐHH', 'TB - Thương binh',
    'LS - Liệt sĩ', 'UD - Cách mạng lão thành, tiền khởi nghĩa, tù đày',
    'CH - Con của người HĐKC bị nhiễm CĐHH', 'QB - Bệnh binh',
    'CC - Có công'
  ],
  DanhMucTinhTrang: ['Đang hưởng', 'Tạm dừng', 'Đã thôi hưởng'],
  DanhMucHinhThucNhan: ['Tiền mặt', 'Chuyển khoản', 'Khác']
};

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Hệ thống thống kê chính sách - Xã Thái Mỹ')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** Chạy một lần để tạo Google Sheets mới và các danh mục mặc định. */
function setupDatabase() {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty(APP_CONFIG.SPREADSHEET_ID_PROPERTY);
  let ss;

  if (id) {
    try { ss = SpreadsheetApp.openById(id); } catch (err) { ss = null; }
  }
  if (!ss) {
    ss = SpreadsheetApp.create('CƠ SỞ DỮ LIỆU - THỐNG KÊ CHÍNH SÁCH XÃ THÁI MỸ');
    props.setProperty(APP_CONFIG.SPREADSHEET_ID_PROPERTY, ss.getId());
  }

  Object.keys(HEADERS).forEach(name => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    const headers = HEADERS[name];
    if (sh.getLastRow() === 0) {
      sh.getRange(1, 1, 1, headers.length).setValues([headers]);
      sh.setFrozenRows(1);
      sh.getRange(1, 1, 1, headers.length)
        .setFontWeight('bold').setBackground('#0b63ce').setFontColor('#ffffff');
      sh.autoResizeColumns(1, headers.length);
    }
    if (DEFAULTS[name] && sh.getLastRow() < 2) {
      sh.getRange(2, 1, DEFAULTS[name].length, 1)
        .setValues(DEFAULTS[name].map(x => [x]));
    }
  });

  // Xóa sheet mặc định nếu không thuộc danh mục cấu hình.
  ss.getSheets().forEach(sh => {
    if (!Object.keys(HEADERS).includes(sh.getName()) && ss.getSheets().length > 1) {
      ss.deleteSheet(sh);
    }
  });

  Logger.log('DATABASE_URL=' + ss.getUrl());
  return { success: true, url: ss.getUrl(), id: ss.getId() };
}

function getDatabase_() {
  const id = PropertiesService.getScriptProperties()
    .getProperty(APP_CONFIG.SPREADSHEET_ID_PROPERTY);
  if (!id) throw new Error('Chưa khởi tạo dữ liệu. Hãy chạy setupDatabase() trong Apps Script.');
  return SpreadsheetApp.openById(id);
}

function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

function getRows_(sheetName) {
  const sh = getDatabase_().getSheetByName(sheetName);
  if (!sh) throw new Error('Không tìm thấy sheet: ' + sheetName);
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0].map(String);
  return values.slice(1).filter(row => row.some(v => v !== '' && v !== null))
    .map(row => {
      const obj = {};
      headers.forEach((h, i) => obj[h] = serializeValue_(row[i]));
      return obj;
    });
}

function serializeValue_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  return v;
}

function getBootstrapData() {
  const ss = getDatabase_();
  const list = name => {
    const sh = ss.getSheetByName(name);
    if (!sh || sh.getLastRow() < 2) return [];
    return sh.getRange(2, 1, sh.getLastRow() - 1, 1).getDisplayValues()
      .flat().map(x => x.trim()).filter(Boolean);
  };
  return {
    policies: getRows_(APP_CONFIG.SHEETS.POLICIES),
    staff: getRows_(APP_CONFIG.SHEETS.STAFF),
    options: {
      aps: list(APP_CONFIG.SHEETS.HAMLETS),
      diems: list(APP_CONFIG.SHEETS.CATEGORIES),
      statuses: list(APP_CONFIG.SHEETS.STATUSES),
      paymentMethods: list(APP_CONFIG.SHEETS.PAYMENT)
    }
  };
}

function savePolicy(record) {
  const data = normalizePolicy_(record);
  if (!data.HoTen) throw new Error('Vui lòng nhập họ tên người hưởng.');
  if (!data.Ap) throw new Error('Vui lòng chọn ấp.');
  if (!data.DienChinhSach) throw new Error('Vui lòng chọn diện chính sách.');
  return saveRecord_(APP_CONFIG.SHEETS.POLICIES, data, HEADERS.HoSoChinhSach);
}

function normalizePolicy_(r) {
  r = r || {};
  return {
    ID: String(r.ID || ''),
    HoTen: clean_(r.HoTen),
    CCCD: clean_(r.CCCD),
    NgaySinh: clean_(r.NgaySinh),
    GioiTinh: clean_(r.GioiTinh),
    Ap: clean_(r.Ap),
    DienChinhSach: clean_(r.DienChinhSach),
    HinhThucNhan: clean_(r.HinhThucNhan),
    TinhTrang: clean_(r.TinhTrang) || 'Đang hưởng',
    Thang: Number(r.Thang || 0),
    Nam: Number(r.Nam || new Date().getFullYear()),
    SoTien: Number(r.SoTien || 0),
    GhiChu: clean_(r.GhiChu)
  };
}

function saveStaff(record) {
  const r = record || {};
  const data = {
    ID: String(r.ID || ''),
    HoTen: clean_(r.HoTen),
    DonVi: clean_(r.DonVi),
    ChucVu: clean_(r.ChucVu),
    Ap: clean_(r.Ap),
    SoDienThoai: clean_(r.SoDienThoai),
    Email: clean_(r.Email),
    TrangThai: clean_(r.TrangThai) || 'Đang công tác'
  };
  if (!data.HoTen) throw new Error('Vui lòng nhập họ tên nhân sự.');
  return saveRecord_(APP_CONFIG.SHEETS.STAFF, data, HEADERS.NhanSu);
}

function clean_(v) {
  return String(v === undefined || v === null ? '' : v).trim();
}

function saveRecord_(sheetName, record, headers) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = getDatabase_().getSheetByName(sheetName);
    const now = new Date();
    const id = record.ID || Utilities.getUuid();
    const last = sh.getLastRow();
    let rowIndex = -1;
    if (record.ID && last >= 2) {
      const ids = sh.getRange(2, 1, last - 1, 1).getDisplayValues().flat();
      const i = ids.indexOf(record.ID);
      if (i >= 0) rowIndex = i + 2;
    }
    const existingCreated = rowIndex > 0 ? sh.getRange(rowIndex, headers.indexOf('NgayTao') + 1).getValue() : now;
    record.ID = id;
    record.NgayTao = existingCreated || now;
    record.NgayCapNhat = now;
    const values = headers.map(h => record[h] === undefined ? '' : record[h]);
    if (rowIndex > 0) sh.getRange(rowIndex, 1, 1, headers.length).setValues([values]);
    else sh.appendRow(values);
    return { success: true, id: id };
  } finally {
    lock.releaseLock();
  }
}

function deletePolicy(id) {
  return deleteRecord_(APP_CONFIG.SHEETS.POLICIES, id);
}
function deleteStaff(id) {
  return deleteRecord_(APP_CONFIG.SHEETS.STAFF, id);
}
function deleteRecord_(sheetName, id) {
  if (!id) throw new Error('Thiếu mã bản ghi.');
  const sh = getDatabase_().getSheetByName(sheetName);
  if (sh.getLastRow() < 2) return { success: false };
  const ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getDisplayValues().flat();
  const i = ids.indexOf(String(id));
  if (i < 0) throw new Error('Không tìm thấy bản ghi.');
  sh.deleteRow(i + 2);
  return { success: true };
}

function getDashboard(filters) {
  const all = getRows_(APP_CONFIG.SHEETS.POLICIES);
  const f = filters || {};
  const filtered = all.filter(r => {
    if (f.month && Number(r.Thang) !== Number(f.month)) return false;
    if (f.year && Number(r.Nam) !== Number(f.year)) return false;
    if (f.ap && r.Ap !== f.ap) return false;
    if (f.diem && r.DienChinhSach !== f.diem) return false;
    if (f.method && r.HinhThucNhan !== f.method) return false;
    if (f.status && r.TinhTrang !== f.status) return false;
    if (f.q) {
      const q = String(f.q).toLowerCase();
      const hay = [r.HoTen, r.CCCD, r.GhiChu, r.Ap, r.DienChinhSach].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const uniquePeople = new Set(filtered.map(r => r.CCCD || r.HoTen).filter(Boolean));
  return {
    totalRecords: filtered.length,
    beneficiaries: uniquePeople.size,
    categories: new Set(filtered.map(r => r.DienChinhSach).filter(Boolean)).size,
    hamlets: new Set(filtered.map(r => r.Ap).filter(Boolean)).size,
    statusGroups: new Set(filtered.map(r => r.TinhTrang).filter(Boolean)).size,
    byHamlet: countBy_(filtered, 'Ap'),
    byCategory: countBy_(filtered, 'DienChinhSach'),
    byStatus: countBy_(filtered, 'TinhTrang'),
    byMethod: countBy_(filtered, 'HinhThucNhan')
  };
}

function countBy_(rows, key) {
  const out = {};
  rows.forEach(r => {
    const name = r[key] || 'Chưa cập nhật';
    out[name] = (out[name] || 0) + 1;
  });
  return Object.keys(out).map(name => ({ label: name, value: out[name] }))
    .sort((a, b) => b.value - a.value);
}

function exportExcel(type, filters) {
  const data = type === 'staff' ? getRows_(APP_CONFIG.SHEETS.STAFF) : getRows_(APP_CONFIG.SHEETS.POLICIES);
  const selected = type === 'staff' ? data : filterPolicyRows_(data, filters || {});
  const headers = type === 'staff' ? HEADERS.NhanSu : HEADERS.HoSoChinhSach;
  const temp = SpreadsheetApp.create('TMP_EXPORT_' + Date.now());
  const sh = temp.getSheets()[0];
  sh.setName(type === 'staff' ? 'NhanSu' : 'HoSoChinhSach');
  sh.getRange(1, 1, 1, headers.length).setValues([headers]);
  if (selected.length) {
    const values = selected.map(r => headers.map(h => r[h] === undefined ? '' : r[h]));
    sh.getRange(2, 1, values.length, headers.length).setValues(values);
  }
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#0b63ce').setFontColor('#ffffff');
  sh.autoResizeColumns(1, headers.length);
  SpreadsheetApp.flush();

  const url = 'https://www.googleapis.com/drive/v3/files/' + temp.getId() +
    '/export?mimeType=application%2Fvnd.openxmlformats-officedocument.spreadsheetml.sheet';
  const response = UrlFetchApp.fetch(url, {
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
    muteHttpExceptions: true
  });
  const code = response.getResponseCode();
  if (code !== 200) {
    DriveApp.getFileById(temp.getId()).setTrashed(true);
    throw new Error('Không thể tạo Excel. Mã phản hồi: ' + code);
  }
  const blob = response.getBlob().setName(type === 'staff' ? 'Thong_ke_nhan_su_Thai_My.xlsx' : 'Thong_ke_ho_so_chinh_sach_Thai_My.xlsx');
  const base64 = Utilities.base64Encode(blob.getBytes());
  DriveApp.getFileById(temp.getId()).setTrashed(true);
  return { filename: blob.getName(), mimeType: blob.getContentType(), base64: base64 };
}

function filterPolicyRows_(rows, f) {
  return rows.filter(r => {
    if (f.month && Number(r.Thang) !== Number(f.month)) return false;
    if (f.year && Number(r.Nam) !== Number(f.year)) return false;
    if (f.ap && r.Ap !== f.ap) return false;
    if (f.diem && r.DienChinhSach !== f.diem) return false;
    if (f.method && r.HinhThucNhan !== f.method) return false;
    if (f.status && r.TinhTrang !== f.status) return false;
    if (f.q && ![r.HoTen, r.CCCD, r.GhiChu, r.Ap, r.DienChinhSach].join(' ').toLowerCase().includes(String(f.q).toLowerCase())) return false;
    return true;
  });
}
