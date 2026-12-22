const toolsRegistry = {
  image: [
    { id: 'imgConvert', name: '1. Format Converter (JPG/PNG/WebP/ICO)', multi: false, accept: 'image/*' },
    { id: 'kb', name: '2. Exact KB / MB Size Reducer', multi: false, accept: 'image/*' },
    { id: 'collage', name: '3. Image Collage Maker', multi: true, accept: 'image/*' },
    { id: 'resizeAspect', name: '4. Compress, Resize & Aspect Ratio', multi: false, accept: 'image/*' },
    { id: 'watermark', name: '5. Add Watermark', multi: false, accept: 'image/*' },
    { id: 'enhanceDpi', name: '6. Quality, DPI & Resolution Enhance', multi: false, accept: 'image/*' },
    { id: 'filters', name: '7. Creative Image Filters', multi: false, accept: 'image/*' }
  ],
  pdf: [
    { id: 'imgPdfTwoWay', name: '1. Images ↔ PDF', multi: true, accept: 'image/*,.pdf' },
    { id: 'wordPdfTwoWay', name: '2. Word (DOCX) ↔ PDF', multi: false, accept: '.doc,.docx,.pdf' },
    { id: 'pptPdfTwoWay', name: '3. PPT (PPTX) ↔ PDF', multi: false, accept: '.ppt,.pptx,.pdf' },
    { id: 'merge', name: '4. Merge Multiple PDFs', multi: true, accept: '.pdf' },
    { id: 'editOrgPdf', name: '5. Edit & Organize PDF', multi: false, accept: '.pdf' }
  ],
  util: [
    { id: 'sheet', name: 'CSV to XLSX / XLSX to CSV', multi: false, accept: '.csv,.xlsx,.xls' },
    { id: 'zip', name: 'Batch Rename & ZIP', multi: true, accept: '*/*' }
  ],
  dev: [
    { id: 'json', name: 'JSON Formatter', noFile: true },
    { id: 'b64', name: 'Base64 Encode/Decode', noFile: true }
  ]
};

let currentCat = 'image';
let currentTool = toolsRegistry.image[0];
let selectedFiles = [];

const tiltCard = document.getElementById('heroTiltCard');
if (tiltCard) {
  tiltCard.addEventListener('mousemove', function (e) {
    const rect = tiltCard.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    tiltCard.style.transform = 'perspective(800px) rotateY(' + (x * 20) + 'deg) rotateX(' + (-y * 20) + 'deg)';
  });
  tiltCard.addEventListener('mouseleave', function () {
    tiltCard.style.transform = 'perspective(800px) rotateY(0deg) rotateX(0deg)';
  });
}

const dropZone = document.getElementById('dropZone');
if (dropZone) {
  dropZone.addEventListener('dragover', function (e) {
    e.preventDefault();
    dropZone.classList.add('dragover');
  });
  dropZone.addEventListener('dragleave', function () {
    dropZone.classList.remove('dragover');
  });
  dropZone.addEventListener('drop', function (e) {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    if (e.dataTransfer.files.length) {
      handleFileSelect(e.dataTransfer.files);
    }
  });
}

function selectCat(cat, btn) {
  currentCat = cat;
  document.querySelectorAll('.dock-btn').forEach(function (b) {
    b.classList.remove('active');
  });
  if (btn) btn.classList.add('active');

  const pillContainer = document.getElementById('toolPills');
  pillContainer.innerHTML = '';

  toolsRegistry[cat].forEach(function (tool, index) {
    const pill = document.createElement('button');
    pill.className = 'pill-item' + (index === 0 ? ' active' : '');
    pill.innerText = tool.name;
    pill.onclick = function () {
      document.querySelectorAll('.pill-item').forEach(function (p) {
        p.classList.remove('active');
      });
      pill.classList.add('active');
      loadTool(tool);
    };
    pillContainer.appendChild(pill);
  });

  loadTool(toolsRegistry[cat][0]);
}

function loadTool(tool) {
  currentTool = tool;
  selectedFiles = [];
  document.getElementById('activeToolTitle').innerText = tool.name;
  document.getElementById('activeToolBadge').innerText = currentCat.toUpperCase();

  const dz = document.getElementById('dropZone');
  const fileInp = document.getElementById('fileInput');
  const controls = document.getElementById('toolControls');

  resetFileUI();
  resetOutputUI();

  if (tool.noFile) {
    dz.classList.add('hidden');
  } else {
    dz.classList.remove('hidden');
    fileInp.multiple = !!tool.multi;
    fileInp.accept = tool.accept || '*/*';
  }

  if (tool.id === 'imgConvert') {
    controls.innerHTML =
      '<label class="field-lbl">CONVERT TO FORMAT</label>' +
      '<select id="convFmt" class="studio-input">' +
      '<option value="JPG">JPG</option><option value="JPEG">JPEG</option><option value="PNG">PNG</option>' +
      '<option value="WEBP">WebP</option><option value="BMP">BMP</option><option value="TIFF">TIFF</option><option value="ICO">ICO</option>' +
      '</select>';
  } else if (tool.id === 'kb') {
    controls.innerHTML =
      '<label class="field-lbl">TARGET SIZE (WITHOUT LOSING QUALITY)</label>' +
      '<div style="display:grid;grid-template-columns:2fr 1fr;gap:10px">' +
      '<input type="number" id="kbVal" value="200" step="any" min="1" class="studio-input">' +
      '<select id="unitVal" class="studio-input"><option value="KB">KB</option><option value="MB">MB</option></select>' +
      '</div>';
  } else if (tool.id === 'collage') {
    controls.innerHTML =
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' +
      '<div><label class="field-lbl">COLUMNS (1-6)</label><input type="number" id="colCount" value="2" min="1" max="6" class="studio-input"></div>' +
      '<div><label class="field-lbl">SPACING (PX)</label><input type="number" id="colGap" value="12" min="0" max="50" class="studio-input"></div>' +
      '</div>';
  } else if (tool.id === 'resizeAspect') {
    controls.innerHTML =
      '<label class="field-lbl">ASPECT RATIO PRESET</label>' +
      '<select id="aspectVal" class="studio-input">' +
      '<option value="free">Custom / Keep Original Ratio</option>' +
      '<option value="1:1">1:1 Square</option><option value="16:9">16:9 Widescreen</option>' +
      '<option value="4:5">4:5 Portrait</option><option value="9:16">9:16 Story</option><option value="4:3">4:3 Standard</option>' +
      '</select>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' +
      '<input type="number" id="resW" placeholder="Width px (optional)" class="studio-input">' +
      '<input type="number" id="resH" placeholder="Height px (optional)" class="studio-input">' +
      '</div>' +
      '<label class="field-lbl">COMPRESSION QUALITY (10 - 100)</label>' +
      '<input type="number" id="resQual" value="85" min="10" max="100" class="studio-input">';
  } else if (tool.id === 'watermark') {
    controls.innerHTML =
      '<label class="field-lbl">WATERMARK TEXT</label>' +
      '<input type="text" id="wmText" value="© SPIDEY STUDIO" class="studio-input">' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' +
      '<div><label class="field-lbl">POSITION</label><select id="wmPos" class="studio-input"><option value="bottom-right">Bottom Right</option><option value="bottom-left">Bottom Left</option><option value="top-left">Top Left</option><option value="center">Center</option></select></div>' +
      '<div><label class="field-lbl">OPACITY (50-255)</label><input type="number" id="wmOp" value="190" min="50" max="255" class="studio-input"></div>' +
      '</div>';
  } else if (tool.id === 'enhanceDpi') {
    controls.innerHTML =
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' +
      '<div><label class="field-lbl">PRINT DPI</label><select id="dpiVal" class="studio-input"><option value="300">300 DPI</option><option value="600">600 DPI</option><option value="150">150 DPI</option><option value="72">72 DPI</option></select></div>' +
      '<div><label class="field-lbl">UPSCALE</label><select id="scaleVal" class="studio-input"><option value="1.0">1x Original</option><option value="1.5">1.5x HD</option><option value="2.0">2x Ultra</option></select></div>' +
      '</div>' +
      '<label class="field-lbl">SHARPNESS BOOST</label>' +
      '<input type="number" id="sharpVal" value="1.3" step="0.1" min="0.5" max="3.0" class="studio-input">';
  } else if (tool.id === 'filters') {
    controls.innerHTML =
      '<label class="field-lbl">SELECT FILTER</label>' +
      '<select id="filterPreset" class="studio-input">' +
      '<option value="spiderverse">Spider-Verse Neon Contrast</option><option value="bw">Classic Noir (B&W)</option>' +
      '<option value="sepia">Vintage Sepia</option><option value="warm">Golden Hour Warm</option>' +
      '<option value="cool">Midnight Blue Cool</option><option value="sharpen">Crisp Sharpen</option><option value="blur">Soft Blur</option>' +
      '</select>';
  } else if (tool.id === 'imgPdfTwoWay') {
    controls.innerHTML =
      '<label class="field-lbl">CONVERSION MODE</label>' +
      '<select id="imgPdfDir" class="studio-input">' +
      '<option value="toPdf">Images (JPG/PNG) → Single PDF</option>' +
      '<option value="toImg">PDF → High-Res JPG Images (ZIP)</option>' +
      '</select>';
  } else if (tool.id === 'wordPdfTwoWay') {
    controls.innerHTML =
      '<label class="field-lbl">CONVERSION MODE</label>' +
      '<select id="wordPdfDir" class="studio-input">' +
      '<option value="pdfToWord">PDF → Editable Word (.docx)</option>' +
      '<option value="wordToPdf">Word (.docx) → PDF</option>' +
      '</select>';
  } else if (tool.id === 'pptPdfTwoWay') {
    controls.innerHTML =
      '<label class="field-lbl">CONVERSION MODE</label>' +
      '<select id="pptPdfDir" class="studio-input">' +
      '<option value="pdfToPpt">PDF → PowerPoint Slides (.pptx)</option>' +
      '<option value="pptToPdf">PowerPoint (.pptx) → PDF</option>' +
      '</select>';
  } else if (tool.id === 'merge') {
    controls.innerHTML = '<p style="font-size:12px;color:#94a3b8;margin-bottom:12px">Upload 2 or more PDF files in the box above to combine them.</p>';
  } else if (tool.id === 'editOrgPdf') {
    controls.innerHTML =
      '<label class="field-lbl">SORT / REORDER & DELETE PAGES (E.G. 3, 1, 2)</label>' +'' +
'' +
'ROTATE PAGES0°90°180°270°' +
'PAGE NUMBERSAdd Page NumbersNo Page Numbers' +
'' +
'WATERMARK TEXT (OPTIONAL)' +
'';
} else if (tool.id === 'zip') {
controls.innerHTML = 'BATCH PREFIX';
} else if (tool.id === 'json') {
controls.innerHTML = 'PASTE RAW JSON<textarea id="txtIn" rows="6" placeholder=\'{"hero":"Spider-Man"}\' class="studio-textarea">';
} else if (tool.id === 'b64') {
controls.innerHTML = 'MODEEncode to Base64Decode from Base64';
} else {
controls.innerHTML = '';
}
}function handleFileSelect(fileList) {
selectedFiles = Array.from(fileList);
if (!selectedFiles.length) return;
document.getElementById('dropPrompt').classList.add('hidden');
document.getElementById('filePreviewBox').classList.remove('hidden');
const first = selectedFiles[0];
const totalBytes = selectedFiles.reduce(function (s, f) { return s + f.size; }, 0);
document.getElementById('selectedFileName').innerText = selectedFiles.length > 1 ? selectedFiles.length + ' files selected' : first.name;
document.getElementById('selectedFileSize').innerText = (totalBytes / 1024).toFixed(1) + ' KB';
const thumb = document.getElementById('imgThumb');
const icon = document.getElementById('fileIconBadge');
if (first.type.startsWith('image/')) {
thumb.src = URL.createObjectURL(first);
thumb.classList.remove('hidden');
icon.classList.add('hidden');
} else {
thumb.classList.add('hidden');
icon.classList.remove('hidden');
}
}function clearFile(e) {
e.stopPropagation();
selectedFiles = [];
document.getElementById('fileInput').value = '';
resetFileUI();
}
function resetFileUI() {
document.getElementById('dropPrompt').classList.remove('hidden');
document.getElementById('filePreviewBox').classList.add('hidden');
}
function resetOutputUI() {
document.getElementById('statusTag').innerText = 'READY';
document.getElementById('fullPreviewBtn').classList.add('hidden');
const emptyIcon = document.getElementById('emptyOutIcon');
if (emptyIcon) emptyIcon.classList.remove('hidden');
document.getElementById('outHeading').innerText = 'Awaiting Input File';
document.getElementById('outSubtext').innerText = 'Drop a file on the left and click Execute to preview your result here.';
const imgPrev = document.getElementById('resultImagePreview');
if (imgPrev) imgPrev.classList.add('hidden');
const pdfPrev = document.getElementById('resultPdfPreview');
if (pdfPrev) pdfPrev.classList.add('hidden');
document.getElementById('textOutputBox').classList.add('hidden');
document.getElementById('downloadBtn').classList.add('hidden');
}function addHistoryItem(title, url, filename) {
const grid = document.getElementById('historyGrid');
const empty = grid.querySelector('.empty-history');
if (empty) empty.remove();
const card = document.createElement('div');
card.className = 'hist-card';
card.innerHTML =
'' + title + '' +
'' + filename + ' • Just now' +
'↓ Download Again';
grid.prepend(card);
}
async function runCurrentTool() {
const id = currentTool.id;if (id === 'json') {
try {
const formatted = JSON.stringify(JSON.parse(document.getElementById('txtIn').value), null, 2);
const out = document.getElementById('textOutputBox');
out.value = formatted;
out.classList.remove('hidden');
document.getElementById('statusTag').innerText = 'COMPLETE';
document.getElementById('outHeading').innerText = 'Valid JSON Formatted';
document.getElementById('outSubtext').innerText = 'Copy your formatted JSON below.';
} catch (e) {
alert('Invalid JSON: ' + e.message);
}
return;
}
if (id === 'b64') {
try {const val = document.getElementById('txtIn').value;
const mode = document.getElementById('bMode').value;
const out = document.getElementById('textOutputBox');
out.value = mode === 'enc' ? btoa(val) : atob(val);
out.classList.remove('hidden');
document.getElementById('statusTag').innerText = 'COMPLETE';
document.getElementById('outHeading').innerText = 'Base64 Conversion Complete';
document.getElementById('outSubtext').innerText = 'Copy your result below.';
} catch (e) {
alert('Invalid Base64 text!');
}
return;
}
if (!selectedFiles.length) {
return alert('Please drop or select a file first!');
}
document.getElementById('statusTag').innerText = 'PROCESSING...';
document.getElementById('outHeading').innerText = 'Web-Slinging Your File...';
const fd = new FormData();
let endpoint = '';
let outName = 'spidey_output';if (id === 'imgConvert') {
const fmt = document.getElementById('convFmt').value;
fd.append('file', selectedFiles[0]);
fd.append('format', fmt);
endpoint = '/api/image/convert';
outName = 'converted.' + fmt.toLowerCase();
} else if (id === 'kb') {
const val = document.getElementById('kbVal').value;
const unit = document.getElementById('unitVal').value;
fd.append('file', selectedFiles[0]);
fd.append('target_val', val);
fd.append('unit', unit);
endpoint = '/api/image/compress-kb';
outName = 'reduced_' + val + unit + '.jpg';
} else if (id === 'collage') {
if (selectedFiles.length < 2) return alert('Please select at least 2 images!');
selectedFiles.forEach(function (f) { fd.append('files', f); });
fd.append('cols', document.getElementById('colCount').value);
fd.append('gap', document.getElementById('colGap').value);
endpoint = '/api/image/collage';
outName = 'spidey_collage.jpg';
} else if (id === 'resizeAspect') {
fd.append('file', selectedFiles[0]);fd.append('aspect', document.getElementById('aspectVal').value);
fd.append('width', document.getElementById('resW').value);
fd.append('height', document.getElementById('resH').value);
fd.append('quality', document.getElementById('resQual').value);
endpoint = '/api/image/resize-aspect';
outName = 'spidey_resized.jpg';
} else if (id === 'watermark') {
fd.append('file', selectedFiles[0]);
fd.append('text', document.getElementById('wmText').value);
fd.append('position', document.getElementById('wmPos').value);
fd.append('opacity', document.getElementById('wmOp').value);
endpoint = '/api/image/watermark';
outName = 'spidey_watermarked.jpg';
} else if (id === 'enhanceDpi') {
fd.append('file', selectedFiles[0]);
fd.append('dpi', document.getElementById('dpiVal').value);
fd.append('scale', document.getElementById('scaleVal').value);
fd.append('sharpness', document.getElementById('sharpVal').value);
endpoint = '/api/image/enhance-dpi';
outName = 'spidey_' + document.getElementById('dpiVal').value + 'dpi.jpg';
} else if (id === 'filters') {
const preset = document.getElementById('filterPreset').value;
fd.append('file', selectedFiles[0]);
fd.append('preset', preset);
endpoint = '/api/image/filter';
outName = 'spidey_' + preset + '.jpg';} else if (id === 'imgPdfTwoWay') {
const dir = document.getElementById('imgPdfDir').value;
if (dir === 'toPdf') {
selectedFiles.forEach(function (f) { fd.append('files', f); });
endpoint = '/api/pdf/from-images';
outName = 'spidey_images.pdf';
} else {
fd.append('file', selectedFiles[0]);
fd.append('format', 'JPG');
endpoint = '/api/pdf/to-images';
outName = 'spidey_pdf_pages.zip';
}
} else if (id === 'wordPdfTwoWay') {
const dir = document.getElementById('wordPdfDir').value;
fd.append('file', selectedFiles[0]);
endpoint = dir === 'pdfToWord' ? '/api/pdf/to-word' : '/api/pdf/from-word';
outName = dir === 'pdfToWord' ? 'spidey_converted.docx' : 'spidey_word.pdf';
} else if (id === 'pptPdfTwoWay') {
const dir = document.getElementById('pptPdfDir').value;
fd.append('file', selectedFiles[0]);
endpoint = dir === 'pdfToPpt' ? '/api/pdf/to-ppt' : '/api/pdf/from-ppt';
outName = dir === 'pdfToPpt' ? 'spidey_slides.pptx' : 'spidey_presentation.pdf';
} else if (id === 'merge') {
selectedFiles.forEach(function (f) { fd.append('files', f); });
endpoint = '/api/pdf/merge';
outName = 'spidey_merged.pdf';
} else if (id === 'editOrgPdf') {
fd.append('file', selectedFiles[0]);
fd.append('order', document.getElementById('pdfOrder').value);
fd.append('rotate', document.getElementById('pdfRot').value);
fd.append('page_numbers', document.getElementById('pdfNums').value);
fd.append('watermark', document.getElementById('pdfWm').value);
endpoint = '/api/pdf/edit-organize';
outName = 'spidey_edited.pdf';
} else if (id === 'sheet') {
fd.append('file', selectedFiles[0]);
endpoint = '/api/util/spreadsheet';
outName = selectedFiles[0].name.toLowerCase().endsWith('.csv') ? 'converted.xlsx' : 'converted.csv';
} else if (id === 'zip') {
selectedFiles.forEach(function (f) { fd.append('files', f); });
fd.append('prefix', document.getElementById('pre').value);
endpoint = '/api/util/zip-rename';
outName = 'spidey_archive.zip';
}const res = await fetch(endpoint, { method: 'POST', body: fd });
if (!res.ok) {
document.getElementById('statusTag').innerText = 'ERROR';
return alert('Server error! Check VS Code terminal.');
}
const blob = await res.blob();
const url = URL.createObjectURL(blob);
  lastPreviewUrl = url;
  lastPreviewType = blob.type;
  lastPreviewName = outName;

const emptyIcon = document.getElementById('emptyOutIcon');
const imgPrev = document.getElementById('resultImagePreview');
const pdfPrev = document.getElementById('resultPdfPreview');
if (emptyIcon) emptyIcon.classList.add('hidden');
if (imgPrev) imgPrev.classList.add('hidden');
if (pdfPrev) pdfPrev.classList.add('hidden');
if (blob.type.startsWith('image/') && imgPrev) {
imgPrev.src = url;
imgPrev.classList.remove('hidden');
} else if (blob.type === 'application/pdf' && pdfPrev) {
pdfPrev.src = url;
pdfPrev.classList.remove('hidden');
} else if (emptyIcon) {
emptyIcon.innerText = '📦';
emptyIcon.classList.remove('hidden');
}const dlBtn = document.getElementById('downloadBtn');
dlBtn.href = url;
dlBtn.download = outName;
dlBtn.classList.remove('hidden');
document.getElementById('fullPreviewBtn').classList.remove('hidden');
const sizeLabel = blob.size >= 1024 * 1024
? (blob.size / (1024 * 1024)).toFixed(2) + ' MB'
: (blob.size / 1024).toFixed(1) + ' KB';
document.getElementById('statusTag').innerText = 'PREVIEW READY';
document.getElementById('outHeading').innerText = outName;
document.getElementById('outSubtext').innerText = 'Final Size: ' + sizeLabel;
addHistoryItem(currentTool.name, url, outName);
}
window.addEventListener('DOMContentLoaded', function () {
selectCat('image', document.querySelector('.dock-btn'));
});let lastPreviewUrl = '';
let lastPreviewType = '';
let lastPreviewName = '';

function openFullPreview() {
  const modal = document.getElementById('fullModal');
  const fImg = document.getElementById('fullImgView');
  const fPdf = document.getElementById('fullPdfView');
  const fTxt = document.getElementById('fullTextView');

  fImg.classList.add('hidden');
  fPdf.classList.add('hidden');
  fTxt.classList.add('hidden');

  const nameLower = (lastPreviewName || '').toLowerCase();
  document.getElementById('fullModalTitle').innerText = lastPreviewName || 'Full Screen Preview';
  const fDl = document.getElementById('fullModalDownload');
  fDl.href = lastPreviewUrl;
  fDl.download = lastPreviewName;

  if (lastPreviewType.startsWith('image/') || /\.(jpg|jpeg|png|webp|bmp|gif|ico)$/.test(nameLower)) {
    fImg.src = lastPreviewUrl;
    fImg.classList.remove('hidden');
  } else if (lastPreviewType === 'application/pdf' || nameLower.endsWith('.pdf')) {
    fPdf.src = lastPreviewUrl;
    fPdf.classList.remove('hidden');
  } else {
    fTxt.value = document.getElementById('textOutputBox').value ||
      '📦 "' + lastPreviewName + '" is a Word / PowerPoint / ZIP / Excel archive.\n\n' +
      'Browsers cannot directly render .docx, .pptx, or .zip files inside a web page.\n' +
      'Click the green "↓ Download" button at the top-right to open it in MS Word, PowerPoint, or File Explorer!';
    fTxt.classList.remove('hidden');
  }

  modal.classList.remove('hidden');
}


function closeFullPreview() {
  document.getElementById('fullModal').classList.add('hidden');
}
