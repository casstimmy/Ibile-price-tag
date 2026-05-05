const state = {
  headers: [],
  rows: [],
  generatedTags: []
};

const fileInput = document.getElementById("excel-file");
const fileName = document.getElementById("file-name");
const sheetName = document.getElementById("sheet-name");
const nameColumnSelect = document.getElementById("name-column");
const priceColumnSelect = document.getElementById("price-column");
const skuColumnSelect = document.getElementById("sku-column");
const copiesColumnSelect = document.getElementById("copies-column");
const currencySymbolInput = document.getElementById("currency-symbol");
const tagSizeSelect = document.getElementById("tag-size");
const generateButton = document.getElementById("generate-button");
const printButton = document.getElementById("print-button");
const message = document.getElementById("message");
const previewSummary = document.getElementById("preview-summary");
const tagPreview = document.getElementById("tag-preview");
const columnSelects = [nameColumnSelect, priceColumnSelect, skuColumnSelect, copiesColumnSelect];

const detectionHints = {
  name: ["product name", "product", "name", "item", "description"],
  price: ["price", "amount", "selling price", "unit price", "cost"],
  sku: ["sku", "code", "barcode", "item code", "product code"],
  copies: ["copies", "copy", "qty", "quantity", "labels", "tags"]
};

function normalizeHeader(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");
}

function makeUniqueHeaders(headerRow) {
  const counts = new Map();

  return headerRow.map((value, index) => {
    const baseLabel = String(value ?? "").trim() || `Column ${index + 1}`;
    const count = (counts.get(baseLabel) ?? 0) + 1;
    counts.set(baseLabel, count);

    return count === 1 ? baseLabel : `${baseLabel} (${count})`;
  });
}

function resetColumnSelect(select, placeholder, includeBlank = false) {
  select.innerHTML = "";

  if (includeBlank) {
    select.add(new Option("Not used", ""));
  }

  const option = new Option(placeholder, "", true, true);
  option.disabled = true;
  option.hidden = true;
  select.add(option);
  select.disabled = true;
}

function resetColumnSelectors() {
  resetColumnSelect(nameColumnSelect, "Load a file first");
  resetColumnSelect(priceColumnSelect, "Load a file first");
  resetColumnSelect(skuColumnSelect, "Optional", true);
  resetColumnSelect(copiesColumnSelect, "Optional", true);
}

function setGenerateAvailability(isEnabled) {
  generateButton.disabled = !isEnabled;
  columnSelects.forEach((select) => {
    select.disabled = !isEnabled;
  });
}

function populateColumnSelect(select, headers, preferredKey, includeBlank = false) {
  select.innerHTML = "";

  if (includeBlank) {
    select.add(new Option("Not used", ""));
  }

  headers.forEach((header) => {
    select.add(new Option(header, header));
  });

  const detected = detectHeader(headers, preferredKey);
  if (detected) {
    select.value = detected;
  } else if (includeBlank) {
    select.value = "";
  }

  select.disabled = false;
}

function detectHeader(headers, type) {
  const hints = detectionHints[type] ?? [];

  for (const hint of hints) {
    const match = headers.find((header) => normalizeHeader(header) === hint);
    if (match) {
      return match;
    }
  }

  for (const hint of hints) {
    const partialMatch = headers.find((header) => normalizeHeader(header).includes(hint));
    if (partialMatch) {
      return partialMatch;
    }
  }

  return headers[0] ?? "";
}

function setMessage(text, isError = false) {
  message.textContent = text;
  message.style.color = isError ? "#9f1b1b" : "";
}

function formatPrice(value, currencySymbol) {
  if (value === null || value === undefined || value === "") {
    return `${currencySymbol}0.00`;
  }

  const numericValue = Number(String(value).replace(/[^\d.-]/g, ""));
  if (Number.isFinite(numericValue)) {
    return `${currencySymbol}${numericValue.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  }

  return `${currencySymbol}${String(value).trim()}`;
}

function buildBarcodeValue(name, sku, rowIndex) {
  const skuValue = String(sku ?? "").trim().replace(/\s+/g, "").toUpperCase();
  if (skuValue) {
    return skuValue.slice(0, 24);
  }

  const normalizedName = String(name ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 12) || "ITEM";

  return `IBIL${String(rowIndex + 1).padStart(3, "0")}${normalizedName}`;
}

function clearPreview() {
  state.generatedTags = [];
  previewSummary.textContent = "No tags generated yet.";
  tagPreview.className = "tag-preview empty";
  tagPreview.innerHTML = `
    <div class="empty-state">
      <span>Price tags will appear here after you generate them.</span>
    </div>
  `;
  printButton.disabled = true;
}

function renderBarcodes(scope) {
  if (typeof JsBarcode !== "function") {
    return;
  }

  scope.querySelectorAll(".tag-barcode").forEach((barcodeNode) => {
    const barcodeValue = barcodeNode.dataset.barcode || "IBILE";

    try {
      JsBarcode(barcodeNode, barcodeValue, {
        format: "CODE128",
        lineColor: "#5d342a",
        width: 1.08,
        height: 28,
        margin: 0,
        displayValue: false
      });
    } catch (error) {
      const fallback = document.createElement("span");
      fallback.className = "barcode-fallback-text";
      fallback.textContent = barcodeValue;
      barcodeNode.replaceWith(fallback);
    }
  });
}

function renderTags(tags, tagSize) {
  if (!tags.length) {
    clearPreview();
    setMessage("No printable rows found. Check your column selections and data.", true);
    return;
  }

  tagPreview.className = `tag-preview size-${tagSize}`;
  tagPreview.innerHTML = `<div class="tag-grid"></div>`;
  const tagGrid = tagPreview.querySelector(".tag-grid");

  tags.forEach((tag, index) => {
    const article = document.createElement("article");
    article.className = "price-tag";
    article.innerHTML = `
      <div class="tag-header">
        <div class="tag-brand">
          <span class="tag-brand-mark" aria-hidden="true"></span>
          <span>Ibile mart</span>
        </div>
        <p class="tag-title">${escapeHtml(tag.name)}</p>
        <div class="tag-price">${escapeHtml(tag.price)}</div>
      </div>
      <div class="tag-footer">
        <span class="tag-sku">${escapeHtml(tag.codeLabel)}</span>
        <span class="tag-index">${index + 1}/${tags.length}</span>
      </div>
      <div class="tag-barcode-wrap">
        <svg class="tag-barcode" data-barcode="${escapeHtml(tag.barcodeValue)}"></svg>
        <span class="barcode-value">${escapeHtml(tag.barcodeValue)}</span>
      </div>
    `;
    tagGrid.append(article);
  });

  renderBarcodes(tagGrid);
  previewSummary.textContent = `${tags.length} printable tag${tags.length === 1 ? "" : "s"} ready.`;
  printButton.disabled = false;
  setMessage("Tags generated. Review the preview, then print.");
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildTags() {
  if (!state.rows.length || !state.headers.length) {
    setMessage("Upload a file first.", true);
    return;
  }

  const nameKey = nameColumnSelect.value;
  const priceKey = priceColumnSelect.value;
  const skuKey = skuColumnSelect.value;
  const copiesKey = copiesColumnSelect.value;
  const currencySymbol = currencySymbolInput.value.trim() || "₦";
  const tagSize = tagSizeSelect.value;

  if (!nameKey || !priceKey) {
    setMessage("Choose both a product name column and a price column.", true);
    return;
  }

  const tags = [];

  state.rows.forEach((row, rowIndex) => {
    const name = String(row[nameKey] ?? "").trim();
    const priceValue = row[priceKey];

    if (!name || priceValue === null || priceValue === undefined || priceValue === "") {
      return;
    }

    const copiesSource = copiesKey ? Number(row[copiesKey]) : 1;
    const copies = Number.isFinite(copiesSource) && copiesSource > 0 ? Math.floor(copiesSource) : 1;
    const price = formatPrice(priceValue, currencySymbol);
    const sku = skuKey ? String(row[skuKey] ?? "").trim() : "";
    const barcodeValue = buildBarcodeValue(name, sku, rowIndex);
    const codeLabel = sku || barcodeValue;

    for (let index = 0; index < copies; index += 1) {
      tags.push({ name, price, barcodeValue, codeLabel });
    }
  });

  state.generatedTags = tags;
  renderTags(tags, tagSize);
}

function rowsToObjects(rows) {
  const [headerRow = [], ...dataRows] = rows;
  const headers = makeUniqueHeaders(headerRow);
  const objects = dataRows
    .filter((row) => row.some((cell) => cell !== null && cell !== undefined && String(cell).trim() !== ""))
    .map((row) => Object.fromEntries(headers.map((header, index) => [header, row[index] ?? ""])));

  return { headers, objects };
}

function handleWorkbook(file, sheet) {
  const sheetLabel = sheet?.sheet || "First sheet";
  const rows = Array.isArray(sheet?.data) ? sheet.data : [];
  const { headers, objects } = rowsToObjects(rows);

  if (!headers.length) {
    state.headers = [];
    state.rows = [];
    fileName.textContent = file.name;
    sheetName.textContent = `${sheetLabel} • no usable columns`;
    setGenerateAvailability(false);
    resetColumnSelectors();
    clearPreview();
    setMessage("The first sheet looks empty or has no header row.", true);
    return;
  }

  state.headers = headers;
  state.rows = objects;
  fileName.textContent = file.name;
  sheetName.textContent = `${sheetLabel} • ${objects.length} row${objects.length === 1 ? "" : "s"}`;

  populateColumnSelect(nameColumnSelect, headers, "name");
  populateColumnSelect(priceColumnSelect, headers, "price");
  populateColumnSelect(skuColumnSelect, headers, "sku", true);
  populateColumnSelect(copiesColumnSelect, headers, "copies", true);

  setGenerateAvailability(true);
  clearPreview();
  setMessage("File loaded. Confirm the columns, then generate tags.");
}

fileInput.addEventListener("change", async (event) => {
  const [file] = event.target.files;

  if (!file) {
    return;
  }

  if (!file.name.toLowerCase().endsWith(".xlsx")) {
    state.headers = [];
    state.rows = [];
    fileInput.value = "";
    fileName.textContent = "No file selected";
    sheetName.textContent = "No sheet loaded";
    setGenerateAvailability(false);
    resetColumnSelectors();
    clearPreview();
    setMessage("Please upload an .xlsx file.", true);
    return;
  }

  try {
    const [firstSheet] = await readXlsxFile(file);
    handleWorkbook(file, firstSheet);
  } catch (error) {
    state.headers = [];
    state.rows = [];
    setGenerateAvailability(false);
    resetColumnSelectors();
    clearPreview();
    setMessage(`Could not read that file. ${error.message}`, true);
  }
});

generateButton.addEventListener("click", buildTags);

printButton.addEventListener("click", () => {
  if (!state.generatedTags.length) {
    setMessage("Generate tags before printing.", true);
    return;
  }

  window.print();
});

resetColumnSelectors();
setGenerateAvailability(false);
clearPreview();