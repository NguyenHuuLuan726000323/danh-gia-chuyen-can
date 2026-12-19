(function (global) {
  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    global.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function sanitizeFilenamePart(value) {
    return (
      String(value || 'unknown')
        .trim()
        .replace(/[^a-zA-Z0-9_-]+/g, '_')
        .replace(/^_+|_+$/g, '') || 'unknown'
    );
  }

  function escapeCsvCell(value) {
    const str = String(value ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  // --- Pure JS Excel (.xlsx) Builder (Stored ZIP + OOXML) ---
  const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i += 1) {
      let c = i;
      for (let k = 0; k < 8; k += 1) {
        c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      }
      table[i] = c >>> 0;
    }
    return table;
  })();

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i += 1) {
      crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function buildStoredZip(files) {
    const encoder = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (const file of files) {
      const nameBytes = encoder.encode(file.name);
      const dataBytes = file.data instanceof Uint8Array ? file.data : encoder.encode(file.data);
      const crc = crc32(dataBytes);

      const localHeader = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(localHeader.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
      lv.setUint16(8, 0, true); // Method 0 = Stored
      lv.setUint16(10, 0, true);
      lv.setUint16(12, 0x5421, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, dataBytes.length, true);
      lv.setUint32(22, dataBytes.length, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      localHeader.set(nameBytes, 30);

      localParts.push(localHeader, dataBytes);

      const centralHeader = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(centralHeader.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0x5421, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, dataBytes.length, true);
      cv.setUint32(24, dataBytes.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      centralHeader.set(nameBytes, 46);

      centralParts.push(centralHeader);
      offset += localHeader.length + dataBytes.length;
    }

    const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return new Blob([...localParts, ...centralParts, eocd], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
  }

  function escapeXml(value) {
    return String(value ?? '')
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function colIndexToLetter(index) {
    let n = index;
    let letters = '';
    while (n >= 0) {
      letters = String.fromCharCode((n % 26) + 65) + letters;
      n = Math.floor(n / 26) - 1;
    }
    return letters;
  }

  function buildWorksheetXml(rows, colWidths) {
    const colsXml = Array.isArray(colWidths) && colWidths.length > 0
      ? `<cols>${colWidths
          .map(
            (w, idx) =>
              `<col min="${idx + 1}" max="${idx + 1}" width="${w}" customWidth="1"/>`
          )
          .join('')}</cols>`
      : '';

    const rowsXml = rows
      .map((row, rIdx) => {
        const rowNum = rIdx + 1;
        const styleIdx = rIdx === 0 ? 1 : 2;
        const cellsXml = row
          .map((cell, cIdx) => {
            const ref = `${colIndexToLetter(cIdx)}${rowNum}`;
            if (typeof cell === 'number' && Number.isFinite(cell)) {
              return `<c r="${ref}" t="n" s="${styleIdx}"><v>${cell}</v></c>`;
            }
            return `<c r="${ref}" t="inlineStr" s="${styleIdx}"><is><t xml:space="preserve">${escapeXml(cell)}</t></is></c>`;
          })
          .join('');
        return `<row r="${rowNum}"${rIdx === 0 ? ' ht="24" customHeight="1"' : ''}>${cellsXml}</row>`;
      })
      .join('');

    return (
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      colsXml +
      `<sheetData>${rowsXml}</sheetData>` +
      '</worksheet>'
    );
  }

  function buildXlsxBlob(sheets) {
    const stylesXml =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<fonts count="2">' +
      '<font><sz val="11"/><name val="Calibri"/></font>' +
      '<font><b/><sz val="11"/><color rgb="FF1E3A8A"/><name val="Calibri"/></font>' +
      '</fonts>' +
      '<fills count="3">' +
      '<fill><patternFill patternType="none"/></fill>' +
      '<fill><patternFill patternType="gray125"/></fill>' +
      '<fill><patternFill patternType="solid"><fgColor rgb="FFDBEAFE"/></patternFill></fill>' +
      '</fills>' +
      '<borders count="2">' +
      '<border><left/><right/><top/><bottom/><diagonal/></border>' +
      '<border>' +
      '<left style="thin"><color rgb="FFCBD5E1"/></left>' +
      '<right style="thin"><color rgb="FFCBD5E1"/></right>' +
      '<top style="thin"><color rgb="FFCBD5E1"/></top>' +
      '<bottom style="thin"><color rgb="FFCBD5E1"/></bottom>' +
      '<diagonal/>' +
      '</border>' +
      '</borders>' +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs count="3">' +
      '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
      '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>' +
      '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' +
      '</cellXfs>' +
      '</styleSheet>';

    const sheetOverrides = sheets
      .map(
        (_, idx) =>
          `<Override PartName="/xl/worksheets/sheet${idx + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
      )
      .join('');

    const contentTypesXml =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      sheetOverrides +
      '</Types>';

    const rootRelsXml =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
      '</Relationships>';

    const workbookRelsXml =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      sheets
        .map(
          (_, idx) =>
            `<Relationship Id="rId${idx + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${idx + 1}.xml"/>`
        )
        .join('') +
      `<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
      '</Relationships>';

    const workbookXml =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<sheets>' +
      sheets
        .map((sheet, idx) => {
          const safeName = String(sheet.name || `Sheet${idx + 1}`)
            .replace(/[\\/?*[\]:]/g, ' ')
            .trim()
            .slice(0, 31);
          return `<sheet name="${escapeXml(safeName)}" sheetId="${idx + 1}" r:id="rId${idx + 1}"/>`;
        })
        .join('') +
      '</sheets></workbook>';

    const zipFiles = [
      { name: '[Content_Types].xml', data: contentTypesXml },
      { name: '_rels/.rels', data: rootRelsXml },
      { name: 'xl/workbook.xml', data: workbookXml },
      { name: 'xl/_rels/workbook.xml.rels', data: workbookRelsXml },
      { name: 'xl/styles.xml', data: stylesXml }
    ];

    sheets.forEach((sheet, idx) => {
      zipFiles.push({
        name: `xl/worksheets/sheet${idx + 1}.xml`,
        data: buildWorksheetXml(sheet.rows, sheet.colWidths)
      });
    });

    return buildStoredZip(zipFiles);
  }

  function buildSummaryRows(results) {
    const headers = [
      'STT',
      'MSSV',
      'Họ và tên',
      'Lớp',
      'Bài kiểm tra',
      'Điểm (thang 10)',
      'Kết quả chuyên cần',
      'Số câu đúng',
      'Số câu sai',
      'Bỏ qua',
      'Tổng số câu',
      'Thời gian làm (giây)',
      'Trạng thái nộp',
      'Thời điểm nộp'
    ];

    const dataRows = results.map((item, idx) => {
      const s = item.summary || {};
      const statusLabel = item.status === 'timed_out' ? 'Hết giờ (tự nộp)' : 'Hoàn thành';
      const submittedStr = item.submittedAt
        ? new Date(item.submittedAt).toLocaleString('vi-VN')
        : '';
      return [
        idx + 1,
        item.student?.studentId || '',
        item.student?.fullName || '',
        item.student?.className || '',
        item.examTitle || item.examId || '',
        Number(Number(s.score10 ?? 0).toFixed(2)),
        s.passed ? 'Đạt' : 'Chưa đạt',
        Number(s.correctCount ?? 0),
        Number(s.wrongCount ?? 0),
        Number(s.skippedCount ?? 0),
        Number(s.totalQuestions ?? 0),
        Number(item.durationUsedSeconds ?? 0),
        statusLabel,
        submittedStr
      ];
    });

    return [headers, ...dataRows];
  }

  function buildAttemptDetailRows(result) {
    const headers = [
      'Câu số',
      'Nội dung câu hỏi',
      'Học sinh chọn',
      'Đáp án đúng',
      'Kết quả'
    ];

    const details = Array.isArray(result.details) ? result.details : [];
    const dataRows = details.map((item, idx) => {
      const selectedOpt = (item.options || []).find((o) => o.id === item.selectedOptionId);
      const correctOpt = (item.options || []).find((o) => o.id === item.correctOptionId);
      const selectedText = selectedOpt
        ? `${selectedOpt.id.toUpperCase()}. ${selectedOpt.text}`
        : '(Bỏ qua)';
      const correctText = correctOpt
        ? `${correctOpt.id.toUpperCase()}. ${correctOpt.text}`
        : String(item.correctOptionId || '').toUpperCase();
      const statusText = item.isSkipped ? 'Bỏ qua' : item.isCorrect ? 'Đúng' : 'Sai';

      return [idx + 1, item.content || '', selectedText, correctText, statusText];
    });

    return [headers, ...dataRows];
  }

  function exportResultsAsExcel(results, customFilename) {
    const summaryColWidths = [6, 15, 24, 12, 34, 16, 18, 13, 12, 10, 13, 18, 18, 22];
    const sheets = [
      {
        name: 'Bang diem',
        rows: buildSummaryRows(results),
        colWidths: summaryColWidths
      }
    ];

    // Nếu xuất kết quả của 1 học sinh và có chi tiết câu trả lời, thêm sheet Chi tiết bài làm
    if (results.length === 1 && Array.isArray(results[0]?.details) && results[0].details.length > 0) {
      sheets.push({
        name: 'Chi tiet bai lam',
        rows: buildAttemptDetailRows(results[0]),
        colWidths: [10, 50, 32, 32, 14]
      });
    }

    const blob = buildXlsxBlob(sheets);
    const filename =
      customFilename || `ket-qua-chuyen-can_${new Date().toISOString().slice(0, 10)}.xlsx`;
    triggerDownload(blob, filename);
  }

  function exportResultAsJson(result) {
    const mssv = sanitizeFilenamePart(result.student?.studentId);
    const examId = sanitizeFilenamePart(result.examId);
    const filename = `ket-qua_${mssv}_${examId}.json`;
    const payload = JSON.stringify(result, null, 2);
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    triggerDownload(blob, filename);
  }

  function exportResultsAsCsv(results, customFilename) {
    const headers = [
      'MSSV',
      'Họ và tên',
      'Lớp',
      'Mã đề',
      'Tên bài kiểm tra',
      'Điểm (thang 10)',
      'Kết quả chuyên cần',
      'Số câu đúng',
      'Số câu sai',
      'Bỏ qua',
      'Tổng số câu',
      'Thời gian làm (giây)',
      'Trạng thái nộp',
      'Thời điểm nộp'
    ];

    const rows = results.map((item) => {
      const s = item.summary || {};
      const statusLabel = item.status === 'timed_out' ? 'Hết giờ (tự nộp)' : 'Hoàn thành';
      return [
        item.student?.studentId || '',
        item.student?.fullName || '',
        item.student?.className || '',
        item.examId || '',
        item.examTitle || '',
        Number(s.score10 ?? 0).toFixed(2),
        s.passed ? 'Đạt' : 'Chưa đạt',
        s.correctCount ?? 0,
        s.wrongCount ?? 0,
        s.skippedCount ?? 0,
        s.totalQuestions ?? 0,
        item.durationUsedSeconds ?? 0,
        statusLabel,
        item.submittedAt || ''
      ]
        .map(escapeCsvCell)
        .join(',');
    });

    const csvContent = '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
    const filename = customFilename || `tong-hop-chuyen-can_${new Date().toISOString().slice(0, 10)}.csv`;
    triggerDownload(blob, filename);
  }

  async function readJsonFile(file) {
    const text = await file.text();
    try {
      return JSON.parse(text);
    } catch (_) {
      throw new Error('Không thể phân tích file JSON đã chọn.');
    }
  }

  global.QuizApp = global.QuizApp || {};
  global.QuizApp.exporter = {
    exportResultAsJson,
    exportResultsAsCsv,
    exportResultsAsExcel,
    readJsonFile
  };
})(window);
