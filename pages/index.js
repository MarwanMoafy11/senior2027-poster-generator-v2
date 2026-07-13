import { useEffect, useRef, useState } from 'react';

const DEPARTMENTS = ['Software Engineering', 'Data science', 'Networks and cybersecurity'];

const AI_PROMPT = `Edit this photo and transform the person into a graduation portrait.

Requirements:
- Dress the person in a realistic graduation gown (robe) and graduation cap
- Keep the person's face, hairstyle, facial features, and expression unchanged
- Make the outfit look natural and properly fitted to the body
- Add subtle realistic fabric folds and shadows
- Change the background to a pure clean white studio background
- Improve lighting to look soft and professional
- Enhance image quality and sharpness
- Maintain natural skin tone and realistic details
- Create a professional graduation photoshoot style portrait
- Square composition (1:1 aspect ratio), centered framing with balanced headroom and shoulders fully visible
- High resolution (at least 2048x2048), ultra-realistic`;

export default function Home() {
  const [tab, setTab] = useState('generator');
  const [templates, setTemplates] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [photoImg, setPhotoImg] = useState(null);
  const [photoThumb, setPhotoThumb] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [studentId, setStudentId] = useState('');
  const [fullName, setFullName] = useState('');
  const [department, setDepartment] = useState('');
  const [quote, setQuote] = useState('');
  const [aiOpen, setAiOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [ready, setReady] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState(null);
  const [galleryPosters, setGalleryPosters] = useState([]);
  const [galleryLoading, setGalleryLoading] = useState(false);
  const [galleryDept, setGalleryDept] = useState('');
  const [totalCount, setTotalCount] = useState(null);

  const canvasRef = useRef(null);
  const tplImgCache = useRef({});
  const dragState = useRef({ dragging: false, startX: 0, startY: 0 });

  useEffect(() => {
    fetch('/templates/templates.json')
      .then((r) => r.json())
      .then((list) => {
        setTemplates(list);
        if (list.length) setSelectedId(list[0].id);
      })
      .catch(() => setTemplates([]));
  }, []);

  const currentTemplate = templates.find((t) => t.id === selectedId) || null;

  function loadTemplateImage(tpl) {
    return new Promise((resolve) => {
      if (tplImgCache.current[tpl.id]) {
        resolve(tplImgCache.current[tpl.id]);
        return;
      }
      const img = new Image();
      img.onload = () => {
        tplImgCache.current[tpl.id] = img;
        resolve(img);
      };
      img.onerror = () => resolve(null);
      img.src = tpl.file;
    });
  }

  async function draw() {
    const canvas = canvasRef.current;
    if (!canvas || !currentTemplate) return;
    const w = currentTemplate.canvasWidth || 1080;
    const h = currentTemplate.canvasHeight || 1350;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    const bgImg = await loadTemplateImage(currentTemplate);
    if (bgImg) {
      ctx.drawImage(bgImg, 0, 0, w, h);
    } else {
      ctx.fillStyle = '#e5e5e5';
      ctx.fillRect(0, 0, w, h);
    }

    const { cx, cy, r } = currentTemplate.circle;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    if (photoImg) {
      const base = Math.max((r * 2) / photoImg.width, (r * 2) / photoImg.height);
      const scale = base * zoom;
      const dw = photoImg.width * scale;
      const dh = photoImg.height * scale;
      const dx = cx - dw / 2 + offset.x;
      const dy = cy - dh / 2 + offset.y;
      ctx.drawImage(photoImg, dx, dy, dw, dh);
    } else {
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.font = '24px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Upload your photo', cx, cy);
    }
    ctx.restore();

    if (currentTemplate.namePos && fullName.trim()) {
      const p = currentTemplate.namePos;
      ctx.save();

ctx.textAlign = "center";
ctx.textBaseline = "middle";

ctx.font = `${p.fontWeight || "700"} ${p.fontSize || 36}px "${p.fontFamily || "Space Grotesk"}"`;

ctx.fillStyle = p.color || "#FFFFFF";

ctx.shadowColor = p.shadow || "transparent";
ctx.shadowBlur = p.shadowBlur || 0;

if (p.strokeWidth) {
    ctx.lineWidth = p.strokeWidth;
    ctx.strokeStyle = p.stroke || "#000";
    ctx.strokeText(fullName.trim(), p.x, p.y);
}

ctx.fillText(fullName.trim(), p.x, p.y);

ctx.restore();
    }
    if (currentTemplate.deptPos && department) {
      const p = currentTemplate.deptPos;
    ctx.save();

ctx.textAlign = "center";
ctx.textBaseline = "middle";

ctx.font = `${p.fontWeight || "600"} ${p.fontSize || 24}px "${p.fontFamily || "Space Grotesk"}"`;

ctx.fillStyle = p.color || "#FFFFFF";

ctx.shadowColor = p.shadow || "transparent";
ctx.shadowBlur = p.shadowBlur || 0;

if (p.strokeWidth) {
    ctx.lineWidth = p.strokeWidth;
    ctx.strokeStyle = p.stroke || "#000";
    ctx.strokeText(department, p.x, p.y);
}

ctx.fillText(department, p.x, p.y);

ctx.restore();
    }
  }

useEffect(() => {

    document.fonts.ready.then(() => {
        draw();
    });

}, [
    currentTemplate,
    photoImg,
    zoom,
    offset,
    fullName,
    department
]);

  function handlePhotoChange(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        setPhotoImg(img);
        setZoom(1);
        setOffset({ x: 0, y: 0 });
        setPhotoThumb(ev.target.result);
        setReady(false);
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  function canvasPoint(evt) {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scale = canvas.width / rect.width;
    const clientX = evt.touches ? evt.touches[0].clientX : evt.clientX;
    const clientY = evt.touches ? evt.touches[0].clientY : evt.clientY;
    return { x: (clientX - rect.left) * scale, y: (clientY - rect.top) * scale };
  }

  function onPointerDown(e) {
    if (!photoImg) return;
    const p = canvasPoint(e);
    dragState.current.dragging = true;
    dragState.current.startX = p.x - offset.x;
    dragState.current.startY = p.y - offset.y;
  }

  useEffect(() => {
    function onMove(e) {
      if (!dragState.current.dragging) return;
      const p = canvasPoint(e);
      setOffset({ x: p.x - dragState.current.startX, y: p.y - dragState.current.startY });
    }
    function onUp() {
      dragState.current.dragging = false;
    }
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  function copyPrompt() {
    navigator.clipboard.writeText(AI_PROMPT).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }

  function showStatus(text, ok) {
    setStatus({ text, ok });
    setTimeout(() => setStatus(null), 4500);
  }

  function handleGenerate() {
    draw();
    setReady(true);
    showStatus('Poster generated below. Download it or submit it to the class gallery.', true);
  }

  function handleDownload() {
    const canvas = canvasRef.current;
    const link = document.createElement('a');
    const safeName = fullName.trim().replace(/\s+/g, '_') || 'poster';
    link.download = `senior2027_${safeName}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  async function handleSubmit() {
    if (!studentId.trim()) return showStatus('Add your student ID before submitting.', false);
    if (!fullName.trim()) return showStatus('Add your full name before submitting.', false);
    if (!department) return showStatus('Select your department before submitting.', false);
    if (!photoImg) return showStatus('Upload a photo and generate your poster first.', false);

    setSubmitting(true);
    try {
      const canvas = canvasRef.current;
      const imageDataUrl = canvas.toDataURL('image/jpeg', 0.85);
      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: studentId.trim(),
          fullName: fullName.trim(),
          department,
          quote,
          template: selectedId,
          imageDataUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit');
      showStatus('Submitted! Your poster is now in the class gallery.', true);
    } catch (err) {
      showStatus(err.message || 'Something went wrong submitting your poster.', false);
    }
    setSubmitting(false);
  }

  async function loadGallery(deptOverride) {
    setGalleryLoading(true);
    const dept = deptOverride !== undefined ? deptOverride : galleryDept;
    try {
      const url = dept ? `/api/gallery?department=${encodeURIComponent(dept)}` : '/api/gallery';
      const res = await fetch(url);
      const data = await res.json();
      setGalleryPosters(data.posters || []);
      if (!dept) setTotalCount((data.posters || []).length);
    } catch (err) {
      setGalleryPosters([]);
    }
    setGalleryLoading(false);
  }

  function switchTab(next) {
    setTab(next);
    if (next === 'gallery') loadGallery(galleryDept);
  }

  return (
    <div className="app">
      <header className="top">
        <div>
          <div className="brand">
            IBCU Senior <span>2027</span>
          </div>
          <div className="tag">Graduation poster generator</div>
        </div>
        <div className="tag">{totalCount !== null ? `${totalCount} posters submitted` : ''}</div>
      </header>

      <div className="tabs">
        <button className={tab === 'generator' ? 'active' : ''} onClick={() => switchTab('generator')}>
          Poster generator
        </button>
        <button className={tab === 'gallery' ? 'active' : ''} onClick={() => switchTab('gallery')}>
          Class gallery
        </button>
      </div>

      {tab === 'generator' && (
        <div className="grid">
          <div>
            <div className="panel">
              <p className="field-label">Choose a design</p>
              <div className="templates">
                {templates.map((t) => (
                  <button
                    key={t.id}
                    className={'tpl-btn' + (selectedId === t.id ? ' selected' : '')}
                    onClick={() => {
                      setSelectedId(t.id);
                      setReady(false);
                    }}
                  >
                    <img src={t.file} alt={t.name} />
                    <span className="tpl-name">{t.name}</span>
                  </button>
                ))}
              </div>

              <p className="field-label">Portrait photo</p>
              <label className="upload-box">
                {photoThumb ? (
                  <>
                    <img className="thumb" src={photoThumb} alt="Uploaded portrait" />
                    <span>Click to change photo</span>
                  </>
                ) : (
                  <span>
                    Click to upload
                    <br />
                    <span className="hint">JPG · PNG · WEBP</span>
                  </span>
                )}
                <input type="file" accept="image/png, image/jpeg, image/webp" onChange={handlePhotoChange} />
              </label>

              {photoImg && (
                <>
                  <div className="zoom-row">
                    <span style={{ fontSize: 12, color: 'var(--muted)' }}>Zoom</span>
                    <input
                      type="range"
                      min="100"
                      max="250"
                      value={Math.round(zoom * 100)}
                      onChange={(e) => setZoom(Number(e.target.value) / 100)}
                    />
                    <span>{Math.round(zoom * 100)}%</span>
                  </div>
                  <p className="hint" style={{ margin: '-10px 0 16px' }}>
                    Drag the photo below to reposition it in the circle.
                  </p>
                </>
              )}

              <button className="ai-toggle" onClick={() => setAiOpen(!aiOpen)}>
                <span>Need a graduation photo?</span>
                <span>{aiOpen ? '▴' : '▾'}</span>
              </button>
              {aiOpen && (
                <div className="ai-panel">
                  Don&apos;t have a graduation portrait yet? Upload a plain photo of yourself to{' '}
                  <strong>ChatGPT</strong> (not Gemini) and paste this prompt to generate one with a clean studio
                  background. Then come back here and upload the result above.
                  <pre>{AI_PROMPT}</pre>
                  <button onClick={copyPrompt}>{copied ? 'Copied' : 'Copy prompt'}</button>
                </div>
              )}

              <p className="field-label">Student ID</p>
              <input
                type="text"
                placeholder="e.g. 20230001"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
              />
              <p className="hint" style={{ marginTop: -12 }}>
                Used to find and update your submission later. Resubmitting with the same ID replaces your old poster.
              </p>

              <p className="field-label">Full name</p>
              <input
                type="text"
                placeholder="e.g. Marwan Ahmed"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />

              <p className="field-label">Department</p>
              <select value={department} onChange={(e) => setDepartment(e.target.value)}>
                <option value="">— Select department —</option>
                {DEPARTMENTS.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
              <p className="field-label">Quote</p>

              <input
              type="text"
              placeholder="Write your favorite quote..."
              value={quote}
              maxLength={120}
              onChange={(e) => setQuote(e.target.value)}
            />
          

              <button className="primary" onClick={handleGenerate}>
                Generate poster
              </button>
              <button className="secondary" disabled={!ready} onClick={handleDownload}>
                Download PNG
              </button>
              <button className="secondary" disabled={!ready || submitting} onClick={handleSubmit}>
                {submitting ? 'Submitting…' : 'Submit to class gallery'}
              </button>
              {status && <div className={'status-msg show ' + (status.ok ? 'ok' : 'err')}>{status.text}</div>}
            </div>
          </div>

          <div>
            <div className="canvas-wrap">
              <canvas id="posterCanvas" ref={canvasRef} onPointerDown={onPointerDown} width={1080} height={1350} />
            </div>
            <p className="caption">Live preview — nothing leaves your browser until you submit to the gallery.</p>
          </div>
        </div>
      )}

      {tab === 'gallery' && (
        <section>
          <div className="gallery-filters">
            <select
              value={galleryDept}
              onChange={(e) => {
                setGalleryDept(e.target.value);
                loadGallery(e.target.value);
              }}
            >
              <option value="">All departments</option>
              {DEPARTMENTS.map((d) => (
                <option key={d}>{d}</option>
              ))}
                 </select>

          <button className="refresh" onClick={() => loadGallery(galleryDept)}>
            Refresh
          </button>
        </div>

        {galleryLoading ? (
          <div className="empty-state">Loading posters…</div>
        ) : galleryPosters.length === 0 ? (
          <div className="empty-state">
            No posters yet. Be the first from your department to submit one.
          </div>
        ) : (
          <div className="gallery-grid">
            {galleryPosters.map((p) => (
              <div className="gallery-card" key={p.studentId}>
                <img src={p.photoUrl} alt={p.fullName} />

                <div className="meta">
                  <p className="name">{p.fullName}</p>

                  <p className="dept">{p.department}</p>

                  {p.quote && (
                    <p className="quote">
                      "{p.quote}"
                    </p>
                  )}

                 <a
  href={`/api/download?studentId=${p.studentId}`}
  className="download-btn"
>
  ⬇ Download Poster
</a>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    )}
  </div>
);
}
