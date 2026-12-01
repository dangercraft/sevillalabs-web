const CONFIG = {
  // Cambia a true cuando decidas abrir el sitio al público general (manteniendo /admin protegido en Cloudflare Access)
  PUBLIC_MODE: false,
  // Hash SHA-256 de "<usuario>:<contrasena>:sevillalabs-qd-je"
  // Por defecto: usuario "sevillalabs" y contraseña "19551985"
  CREDENTIAL_HASH: "d551046ce587abcd0503ad0a53f241fb829981bcc94aa0b56bb0e22fd24d09ab",
  SESSION_KEY: "sevillalabs_auth_v1",
  THEME_KEY: "sevillalabs_theme"
};

async function sha256Hex(str) {
  const buf = new TextEncoder().encode(str);
  const hashBuf = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(hashBuf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function initTheme() {
  const saved = localStorage.getItem(CONFIG.THEME_KEY);
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme = saved || (prefersDark ? "dark" : "light");
  document.documentElement.setAttribute("data-theme", theme);
  const btn = document.getElementById("themeToggle");
  if (btn) {
    btn.textContent = theme === "dark" ? "☀️ Modo claro" : "🌙 Modo oscuro";
    btn.onclick = () => {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem(CONFIG.THEME_KEY, next);
      btn.textContent = next === "dark" ? "☀️ Modo claro" : "🌙 Modo oscuro";
    };
  }
}

function showMainSite() {
  document.getElementById("gate").classList.add("hidden");
  document.getElementById("app").classList.remove("hidden");
  loadVersions();
  prefillReportFromUrl();
}

async function initAuthGate() {
  if (CONFIG.PUBLIC_MODE || sessionStorage.getItem(CONFIG.SESSION_KEY) === CONFIG.CREDENTIAL_HASH) {
    showMainSite();
    return;
  }

  const form = document.getElementById("gateForm");
  const errEl = document.getElementById("gateError");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    errEl.textContent = "";
    const u = document.getElementById("gateUser").value.trim().toLowerCase();
    const p = document.getElementById("gatePass").value;
    const h = await sha256Hex(`${u}:${p}:sevillalabs-qd-je`);
    if (h === CONFIG.CREDENTIAL_HASH) {
      sessionStorage.setItem(CONFIG.SESSION_KEY, h);
      showMainSite();
    } else {
      errEl.textContent = "Usuario o contraseña incorrectos.";
    }
  });

  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
    logoutBtn.onclick = () => {
      sessionStorage.removeItem(CONFIG.SESSION_KEY);
      location.reload();
    };
  }
}

async function loadVersions() {
  const tbody = document.getElementById("versionsBody");
  if (!tbody) return;
  try {
    const res = await fetch("./versions.json", { cache: "no-store" });
    const data = await res.json();
    tbody.innerHTML = data.map((v) => `
      <tr>
        <td><strong>v${v.version}</strong><br><small style="color:var(--muted)">build ${v.versionCode}</small></td>
        <td>${v.fecha}</td>
        <td>${v.tamano}</td>
        <td>${v.cambios}</td>
        <td>
          <a class="btn btn-soft" href="${v.apkUrl}" target="_blank" rel="noopener">Descargar APK</a>
          <div style="font-size:11px;color:var(--muted);margin-top:4px;">${v.respaldoNekoVoid}</div>
        </td>
      </tr>
    `).join("");
  } catch (e) {
    tbody.innerHTML = `<tr><td colspan="5">No se pudo cargar el historial de versiones.</td></tr>`;
  }
}

function prefillReportFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const centro = params.get("centro") || "";
  const id = params.get("id") || "";
  const motivo = params.get("motivo") || "";
  const detalle = params.get("detalle") || "";

  if (centro || params.get("reportar") === "1") {
    document.getElementById("repCentro").value = id ? `${centro} (${id})` : centro;
    if (motivo) document.getElementById("repMotivo").value = motivo;
    if (detalle) document.getElementById("repDetalle").value = detalle;
    const sec = document.getElementById("reportar");
    if (sec) sec.scrollIntoView({ behavior: "smooth" });
  }

  const repForm = document.getElementById("reportForm");
  if (repForm) {
    repForm.onsubmit = (e) => {
      e.preventDefault();
      const c = document.getElementById("repCentro").value.trim();
      const m = document.getElementById("repMotivo").value.trim();
      const d = document.getElementById("repDetalle").value.trim();
      const title = encodeURIComponent(`[Reporte de Unidad] ${c || "Centro médico"}`);
      const body = encodeURIComponent(
        `**Unidad / Centro:** ${c}\n**Motivo:** ${m}\n**Información correcta / detalles:**\n${d}\n\n_Enviado desde sevillalabs.qd.je_`
      );
      window.open(`https://github.com/dangercraft/SaludTapachula/issues/new?title=${title}&body=${body}`, "_blank", "noopener");
      document.getElementById("repStatus").textContent = "Se abrió el formulario en GitHub para registrar tu reporte.";
    };
  }
}

document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  initAuthGate();
});
