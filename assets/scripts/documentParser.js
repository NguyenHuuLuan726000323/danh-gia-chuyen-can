(function (global) {
  const PDFJS_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
  const PDFJS_WORKER_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  let pdfJsLoadingPromise = null;

  const HINT_TOKENS = {
    HIGHLIGHT: '\uE001',
    COLOR: '\uE002',
    UNDERLINE: '\uE003',
    BOLD: '\uE004'
  };
  const ALL_HINT_REGEX = /[\uE001-\uE004]/g;

  function inspectRunStyle(rNode) {
    const rPr = rNode.getElementsByTagName('w:rPr')[0];
    if (!rPr) {
      return { highlight: false, color: false, underline: false, bold: false };
    }

    const hlNode = rPr.getElementsByTagName('w:highlight')[0];
    const hlVal = hlNode?.getAttribute('w:val');
    const shdNode = rPr.getElementsByTagName('w:shd')[0];
    const shdFill = shdNode?.getAttribute('w:fill')?.toUpperCase();
    const highlight =
      (Boolean(hlNode) && hlVal !== 'none') ||
      (Boolean(shdFill) && shdFill !== 'AUTO' && shdFill !== 'FFFFFF');

    const colorNode = rPr.getElementsByTagName('w:color')[0];
    const colorVal = colorNode?.getAttribute('w:val')?.toUpperCase();
    const color =
      Boolean(colorVal) &&
      colorVal !== 'AUTO' &&
      colorVal !== '000000' &&
      colorVal !== 'FFFFFF';

    const uNode = rPr.getElementsByTagName('w:u')[0];
    const uVal = uNode?.getAttribute('w:val');
    const underline = Boolean(uNode) && uVal !== 'none';

    const bNode = rPr.getElementsByTagName('w:b')[0];
    const bVal = bNode?.getAttribute('w:val');
    const bold = Boolean(bNode) && bVal !== '0' && bVal !== 'false';

    return { highlight, color, underline, bold };
  }

  function extractRunText(rNode) {
    let text = '';
    const children = Array.from(rNode.childNodes);
    for (const child of children) {
      if (child.nodeName === 'w:t') {
        text += child.textContent || '';
      } else if (child.nodeName === 'w:tab') {
        text += '   ';
      } else if (child.nodeName === 'w:br' || child.nodeName === 'w:cr') {
        text += '\n';
      }
    }
    return text;
  }

  /**
   * Đọc file Word (.docx) thuần JS bằng giải nén ZIP (Central Directory + DecompressionStream)
   * và trích xuất văn bản + dấu hiệu định dạng (màu chữ, highlight, gạch chân, in đậm) từ word/document.xml.
   */
  async function extractTextFromDocx(file) {
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    const view = new DataView(buffer);

    if (bytes.length < 22 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
      throw new Error('File .docx không đúng định dạng Word OpenXML.');
    }

    let eocdPos = -1;
    const minPos = Math.max(0, bytes.length - 65557);
    for (let i = bytes.length - 22; i >= minPos; i -= 1) {
      if (
        bytes[i] === 0x50 &&
        bytes[i + 1] === 0x4b &&
        bytes[i + 2] === 0x05 &&
        bytes[i + 3] === 0x06
      ) {
        eocdPos = i;
        break;
      }
    }
    if (eocdPos < 0) {
      throw new Error('Không đọc được cấu trúc ZIP của file Word (.docx).');
    }

    const totalEntries = view.getUint16(eocdPos + 10, true);
    let pos = view.getUint32(eocdPos + 16, true);
    const decoder = new TextDecoder('utf-8');

    let docXmlEntry = null;
    for (let idx = 0; idx < totalEntries && pos + 46 <= bytes.length; idx += 1) {
      if (view.getUint32(pos, true) !== 0x02014b50) break;
      const compressionMethod = view.getUint16(pos + 10, true);
      const compressedSize = view.getUint32(pos + 20, true);
      const nameLen = view.getUint16(pos + 28, true);
      const extraLen = view.getUint16(pos + 30, true);
      const commentLen = view.getUint16(pos + 32, true);
      const localHeaderOffset = view.getUint32(pos + 42, true);

      const fileName = decoder.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
      if (fileName === 'word/document.xml') {
        docXmlEntry = { compressionMethod, compressedSize, localHeaderOffset };
        break;
      }
      pos += 46 + nameLen + extraLen + commentLen;
    }

    if (!docXmlEntry) {
      throw new Error('Không tìm thấy nội dung word/document.xml trong file .docx.');
    }

    const lh = docXmlEntry.localHeaderOffset;
    if (lh + 30 > bytes.length || view.getUint32(lh, true) !== 0x04034b50) {
      throw new Error('Lỗi đọc header dữ liệu trong file .docx.');
    }
    const localNameLen = view.getUint16(lh + 26, true);
    const localExtraLen = view.getUint16(lh + 28, true);
    const dataStart = lh + 30 + localNameLen + localExtraLen;
    const compressedSlice = bytes.subarray(dataStart, dataStart + docXmlEntry.compressedSize);

    let xmlText = '';
    if (docXmlEntry.compressionMethod === 0) {
      xmlText = decoder.decode(compressedSlice);
    } else if (docXmlEntry.compressionMethod === 8) {
      if (typeof global.DecompressionStream !== 'function') {
        throw new Error('Trình duyệt hiện tại chưa hỗ trợ DecompressionStream để giải nén .docx.');
      }
      const ds = new global.DecompressionStream('deflate-raw');
      const writer = ds.writable.getWriter();
      writer.write(compressedSlice);
      writer.close();
      xmlText = await new Response(ds.readable).text();
    } else {
      throw new Error(`Phương thức nén .docx (${docXmlEntry.compressionMethod}) chưa được hỗ trợ.`);
    }

    const xmlDoc = new DOMParser().parseFromString(xmlText, 'application/xml');
    const paragraphs = Array.from(xmlDoc.getElementsByTagName('w:p'));
    const lines = [];

    for (const p of paragraphs) {
      let line = '';
      const runs = Array.from(p.getElementsByTagName('w:r'));
      if (runs.length > 0) {
        for (const r of runs) {
          const text = extractRunText(r);
          if (!text) continue;
          const style = inspectRunStyle(r);
          const trimmed = text.trim();
          const trimmedLen = trimmed.length;
          const isPrefixOnly = /^\*?\s*[A-Fa-f]\s*[.):]?$/.test(trimmed);
          let tagged = text;
          if (!isPrefixOnly && trimmedLen >= 2) {
            if (style.highlight) tagged += HINT_TOKENS.HIGHLIGHT;
            if (style.color) tagged += HINT_TOKENS.COLOR;
            if (style.underline) tagged += HINT_TOKENS.UNDERLINE;
            if (style.bold) tagged += HINT_TOKENS.BOLD;
          }
          line += tagged;
        }
      } else {
        line = p.textContent || '';
      }

      const cleaned = line.replace(/\r/g, '').trim();
      if (cleaned) {
        lines.push(cleaned);
      }
    }

    return lines.join('\n');
  }

  function ensurePdfJsLoaded() {
    if (global.pdfjsLib) return Promise.resolve(global.pdfjsLib);
    if (pdfJsLoadingPromise) return pdfJsLoadingPromise;

    pdfJsLoadingPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = PDFJS_CDN;
      script.async = true;
      script.onload = () => {
        if (global.pdfjsLib) {
          global.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_CDN;
          resolve(global.pdfjsLib);
        } else {
          reject(new Error('Không khởi tạo được thư viện đọc PDF.'));
        }
      };
      script.onerror = () => {
        pdfJsLoadingPromise = null;
        reject(
          new Error(
            'Không tải được thư viện đọc PDF (cần kết nối Internet để đọc PDF, hoặc bạn hãy lưu đề sang Word .docx / dán văn bản).'
          )
        );
      };
      document.head.appendChild(script);
    });

    return pdfJsLoadingPromise;
  }

  async function extractTextFromPdf(file) {
    const pdfjsLib = await ensurePdfJsLoaded();
    const buffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
    const allLines = [];

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();

      const rows = [];
      for (const item of content.items) {
        if (!item.str) continue;
        const y = Math.round(item.transform[5]);
        const x = item.transform[4];
        let row = rows.find((r) => Math.abs(r.y - y) <= 3);
        if (!row) {
          row = { y, chunks: [] };
          rows.push(row);
        }
        row.chunks.push({ x, str: item.str });
      }

      rows.sort((a, b) => b.y - a.y);
      for (const row of rows) {
        row.chunks.sort((a, b) => a.x - b.x);
        const lineText = row.chunks.map((c) => c.str).join(' ').replace(/\s+/g, ' ').trim();
        if (lineText) allLines.push(lineText);
      }
    }

    const joined = allLines.join('\n').trim();
    if (!joined) {
      throw new Error(
        'File PDF không có lớp văn bản chọn được (có thể là PDF dạng ảnh scan). Vui lòng chuyển sang .docx hoặc gõ/dán văn bản.'
      );
    }
    return joined;
  }

  function extractAnswerKeyBlock(text) {
    const cleanForSearch = text.replace(ALL_HINT_REGEX, '');
    const lines = cleanForSearch.split(/\r?\n/);
    const rawLines = text.split(/\r?\n/);
    const markerIndex = lines.findIndex((line) =>
      /^\s*(?:BẢNG\s+ĐÁP\s+ÁN|ĐÁP\s+ÁN\s+ĐÚNG|ĐÁP\s+ÁN|KEY)\s*[:\-]?\s*$/i.test(line)
    );

    const keyMap = {};
    if (markerIndex < 0) {
      return { bodyText: text, keyMap };
    }

    const bodyText = rawLines.slice(0, markerIndex).join('\n');
    const keySection = lines.slice(markerIndex + 1).join('\n');

    const pairRegex = /(?:Câu\s*)?(\d+)\s*[:.\-–]?\s*([A-Fa-f])\b/gi;
    let match;
    while ((match = pairRegex.exec(keySection)) !== null) {
      keyMap[Number(match[1])] = match[2].toLowerCase();
    }
    return { bodyText, keyMap };
  }

  function splitInlineOptions(line) {
    const optStartRegex =
      /(^|\s{2,}|[.?!]\s)(\*?\s*[A-Fa-f]\s*[.)])(?=\s)|^(\*?\s*[A-Fa-f]\s*:)(?=\s)/g;
    const matches = [];
    let m;
    while ((m = optStartRegex.exec(line)) !== null) {
      const lead = m[1] || '';
      const marker = m[2] || m[3];
      const markerStart = m.index + lead.length;
      matches.push({
        index: markerStart,
        marker
      });
    }

    if (matches.length === 0) return null;

    const prefix = line.slice(0, matches[0].index).trim();
    const parts = [];
    for (let i = 0; i < matches.length; i += 1) {
      const start = matches[i].index;
      const end = i + 1 < matches.length ? matches[i + 1].index : line.length;
      parts.push(line.slice(start, end).trim());
    }
    return { prefix, parts };
  }

  function detectVisualCorrectOption(optionsWithHints) {
    const hintPriority = ['highlight', 'color', 'underline', 'bold'];
    for (const hintKey of hintPriority) {
      const matched = optionsWithHints.filter((opt) => opt.hints[hintKey]);
      if (matched.length === 1) {
        return matched[0].id;
      }
    }
    return '';
  }

  function parseQuizText(rawText, defaultTitle = 'Đề kiểm tra đã nạp') {
    const normalizedText = String(rawText || '')
      .replace(/\r\n/g, '\n')
      .replace(/\u00a0/g, ' ')
      .trim();

    if (!normalizedText) {
      throw new Error('Nội dung đề thi trống.');
    }

    const { bodyText, keyMap } = extractAnswerKeyBlock(normalizedText);
    const lines = bodyText
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.replace(ALL_HINT_REGEX, '').trim().length > 0);

    const questions = [];
    let current = null;
    let lastTarget = null;

    const questionStartRegex = /^(?:Câu(?:\s+hỏi)?\s*(\d+)|(\d+))\s*[:.)\-]\s*(.*)$/i;
    const inlineAnswerRegex = /^(?:Đáp\s*án(?:\s*đúng)?|Answer)\s*[:\-]\s*([A-Fa-f])\b/i;
    const explanationRegex = /^(?:Giải\s*thích|Lời\s*giải|Hướng\s*dẫn)\s*[:\-]\s*(.*)$/i;

    function finalizeCurrent() {
      if (!current) return;
      if (current.options.length >= 2 && current.content.trim()) {
        let correctOptionId = current.correctOptionId;
        let answerSource = correctOptionId ? 'file' : '';

        if (!correctOptionId && keyMap[current.num]) {
          const exists = current.options.some((o) => o.id === keyMap[current.num]);
          if (exists) {
            correctOptionId = keyMap[current.num];
            answerSource = 'file';
          }
        }

        if (!correctOptionId) {
          const visualMatch = detectVisualCorrectOption(current.options);
          if (visualMatch) {
            correctOptionId = visualMatch;
            answerSource = 'file';
          }
        }

        questions.push({
          id: `q${questions.length + 1}`,
          type: 'single',
          content: current.content.replace(ALL_HINT_REGEX, '').trim(),
          image: null,
          points: 1,
          options: current.options.map((o) => ({ id: o.id, text: o.text })),
          correctOptionId: correctOptionId || '',
          answerSource,
          explanation: current.explanation.replace(ALL_HINT_REGEX, '').trim()
        });
      }
      current = null;
      lastTarget = null;
    }

    for (const rawLine of lines) {
      const cleanLine = rawLine.replace(ALL_HINT_REGEX, '').trim();

      const qMatch = cleanLine.match(questionStartRegex);
      if (qMatch) {
        finalizeCurrent();
        const qNum = Number(qMatch[1] || qMatch[2]);
        current = {
          num: qNum,
          content: (qMatch[3] || '').trim(),
          options: [],
          correctOptionId: '',
          explanation: ''
        };
        lastTarget = 'question';
        continue;
      }

      if (!current) continue;

      const ansMatch = cleanLine.match(inlineAnswerRegex);
      if (ansMatch) {
        current.correctOptionId = ansMatch[1].toLowerCase();
        lastTarget = null;
        continue;
      }

      const expMatch = cleanLine.match(explanationRegex);
      if (expMatch) {
        current.explanation = (expMatch[1] || '').trim();
        lastTarget = 'explanation';
        continue;
      }

      const inlineSplit = splitInlineOptions(rawLine);
      if (inlineSplit) {
        if (inlineSplit.prefix) {
          const cleanPrefix = inlineSplit.prefix.replace(ALL_HINT_REGEX, '').trim();
          if (cleanPrefix) {
            current.content = current.content ? `${current.content} ${cleanPrefix}` : cleanPrefix;
          }
        }
        for (const optChunk of inlineSplit.parts) {
          const hints = {
            highlight: optChunk.includes(HINT_TOKENS.HIGHLIGHT),
            color: optChunk.includes(HINT_TOKENS.COLOR),
            underline: optChunk.includes(HINT_TOKENS.UNDERLINE),
            bold: optChunk.includes(HINT_TOKENS.BOLD)
          };
          const cleanChunk = optChunk.replace(ALL_HINT_REGEX, '').trim();
          const m = cleanChunk.match(/^(\*?)\s*([A-Fa-f])\s*[.):]\s*(.*)$/);
          if (!m) continue;

          const hasStar = Boolean(m[1]);
          const optId = m[2].toLowerCase();
          let optText = (m[3] || '').trim();

          const correctTag = /\(\s*(?:đúng|correct|đáp án đúng)\s*\)|\[\s*đúng\s*\]|\*$/i;
          const isMarkedCorrect = hasStar || correctTag.test(optText);
          optText = optText.replace(correctTag, '').trim();

          if (!current.options.some((o) => o.id === optId)) {
            current.options.push({ id: optId, text: optText, hints });
          }
          if (isMarkedCorrect) {
            current.correctOptionId = optId;
          }
          lastTarget = 'option';
        }
        continue;
      }

      if (lastTarget === 'question') {
        current.content = current.content ? `${current.content}\n${cleanLine}` : cleanLine;
      } else if (lastTarget === 'option' && current.options.length > 0) {
        const lastOpt = current.options[current.options.length - 1];
        if (rawLine.includes(HINT_TOKENS.HIGHLIGHT)) lastOpt.hints.highlight = true;
        if (rawLine.includes(HINT_TOKENS.COLOR)) lastOpt.hints.color = true;
        if (rawLine.includes(HINT_TOKENS.UNDERLINE)) lastOpt.hints.underline = true;
        if (rawLine.includes(HINT_TOKENS.BOLD)) lastOpt.hints.bold = true;
        lastOpt.text = `${lastOpt.text} ${cleanLine}`.trim();
      } else if (lastTarget === 'explanation') {
        current.explanation = current.explanation ? `${current.explanation} ${cleanLine}` : cleanLine;
      }
    }

    finalizeCurrent();

    if (questions.length === 0) {
      throw new Error(
        'Không nhận diện được câu hỏi trắc nghiệm nào. Hãy kiểm tra định dạng "Câu 1: ..." và đáp án "A. ... B. ... C. ... D. ...".'
      );
    }

    return {
      id: `custom_${Date.now()}`,
      title: defaultTitle,
      subject: 'Đề đã nạp',
      description: `Nạp tự động gồm ${questions.length} câu hỏi. Thang điểm 10.`,
      durationMinutes: Math.max(5, questions.length),
      passingScore: 5,
      settings: {
        allowShuffleQuestions: true,
        allowShuffleOptions: true,
        warningThresholdSeconds: 60
      },
      questions
    };
  }

  async function parseExamFile(file) {
    const fileName = file.name || 'de-kiem-tra';
    const ext = fileName.split('.').pop()?.toLowerCase() || '';
    const baseTitle =
      fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Đề kiểm tra';

    if (ext === 'json') {
      const text = await file.text();
      let raw;
      try {
        raw = JSON.parse(text);
      } catch (_) {
        throw new Error('File JSON không hợp lệ.');
      }
      const validated = global.QuizApp.loader.validateExamData({
        ...raw,
        id: raw.id || `custom_${Date.now()}`
      });
      validated.questions = validated.questions.map((q) => ({
        ...q,
        answerSource: 'file'
      }));
      return validated;
    }

    if (ext === 'docx') {
      const text = await extractTextFromDocx(file);
      return parseQuizText(text, baseTitle);
    }

    if (ext === 'pdf') {
      const text = await extractTextFromPdf(file);
      return parseQuizText(text, baseTitle);
    }

    if (ext === 'txt' || ext === 'md') {
      const text = await file.text();
      return parseQuizText(text, baseTitle);
    }

    if (ext === 'doc') {
      throw new Error(
        'Định dạng Word cũ (.doc) chưa đọc trực tiếp trên trình duyệt. Hãy lưu lại thành .docx trong Word hoặc copy-dán văn bản.'
      );
    }

    throw new Error(`Định dạng ".${ext}" chưa được hỗ trợ. Hỗ trợ: .docx, .pdf, .txt, .json.`);
  }

  global.QuizApp = global.QuizApp || {};
  global.QuizApp.parser = {
    parseQuizText,
    parseExamFile
  };
})(window);
