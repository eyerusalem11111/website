import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary, isChunkOrModuleLoadError, triggerGuardedHardReload } from './components/ErrorBoundary';
import { getErrorRecoveryTranslations, resolveRecoveryLocale } from './data/errorRecoveryTranslations';
import './index.css';

declare global {
  interface Window {
    __ADOR_APP_MOUNTED__?: boolean;
    __ADOR_FATAL_SHOWN__?: boolean;
  }
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderFatalRecoveryFallback(error: unknown): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  if (window.__ADOR_FATAL_SHOWN__) return;
  window.__ADOR_FATAL_SHOWN__ = true;

  const locale = resolveRecoveryLocale();
  const t = getErrorRecoveryTranslations(locale);
  const dir = locale === 'ar' ? 'rtl' : 'ltr';
  const rawName = (error as { name?: string })?.name || 'MOUNT_ERR';
  const refText = escapeHtml(String(rawName).slice(0, 40));

  let target = document.getElementById('root');
  if (!target && document.body) {
    target = document.createElement('div');
    target.id = 'root';
    document.body.appendChild(target);
  }
  if (!target) return;

  target.innerHTML =
    `<div role="alert" dir="${dir}" style="min-height:100dvh;min-height:100svh;width:100%;background:#004AAD;color:#FFFFFF;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;font-family:system-ui,-apple-system,sans-serif;">` +
    `<div style="max-width:440px;width:100%;background:#FFFFFF;color:#004AAD;border:2px solid #FFFFFF;border-radius:24px;padding:28px 24px;text-align:center;box-sizing:border-box;">` +
    `<div style="width:56px;height:56px;border-radius:16px;background:#004AAD;color:#FFFFFF;display:flex;align-items:center;justify-content:center;margin:0 auto 16px;font-size:26px;font-weight:900;">!</div>` +
    `<h2 style="margin:0 0 10px;font-size:20px;font-weight:800;color:#004AAD;">${escapeHtml(t.title)}</h2>` +
    `<p style="margin:0 0 10px;font-size:14px;line-height:1.5;color:#004AAD;">${escapeHtml(t.description)}</p>` +
    `<p style="margin:0 0 20px;font-size:12px;font-family:monospace;color:#004AAD;">${escapeHtml(t.errorRefLabel)} <bdi>${refText}</bdi></p>` +
    `<div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;">` +
    `<button type="button" id="ador-fatal-reload-btn" style="flex:1 1 140px;padding:12px 18px;border-radius:12px;background:#004AAD;color:#FFFFFF;border:2px solid #004AAD;font-size:14px;font-weight:800;cursor:pointer;">${escapeHtml(t.reloadBtn)}</button>` +
    `<a href="/" style="flex:1 1 140px;padding:12px 18px;border-radius:12px;background:#FFFFFF;color:#004AAD;border:2px solid #004AAD;font-size:14px;font-weight:800;text-decoration:none;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;">${escapeHtml(t.homeBtn)}</a>` +
    `</div></div></div>`;

  const btn = document.getElementById('ador-fatal-reload-btn');
  if (btn) {
    btn.addEventListener('click', () => {
      if (!triggerGuardedHardReload()) {
        window.location.reload();
      }
    });
  }
}

function isIgnorableGlobalError(message: string): boolean {
  if (!message) return true;
  return (
    /ResizeObserver loop/i.test(message) ||
    /^Script error\.?$/i.test(message.trim()) ||
    /removeChild|insertBefore/i.test(message)
  );
}

// Clean up any one-time cache-bust query parameter left after chunk-error recovery
if (typeof window !== 'undefined') {
  try {
    const currentUrl = new URL(window.location.href);
    if (currentUrl.searchParams.has('_ador_refresh')) {
      currentUrl.searchParams.delete('_ador_refresh');
      const cleaned = `${currentUrl.pathname}${currentUrl.search}${currentUrl.hash}`;
      window.history.replaceState(window.history.state, '', cleaned);
    }
  } catch {
    // Ignore history cleanup error
  }

  // Automatically recover from stale Vite dynamic chunk preloads after a WordPress plugin update
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    if (!triggerGuardedHardReload() && !window.__ADOR_APP_MOUNTED__) {
      renderFatalRecoveryFallback(new Error('CHUNK_PRELOAD_ERR'));
    }
  });

  // Global runtime error guard — shows #004AAD/#FFFFFF recovery card instead of blank mobile screen
  window.addEventListener('error', (event) => {
    const err = event.error || new Error(event.message || 'RUNTIME_ERR');
    const msg = String(event.message || (event.error as Error | undefined)?.message || '');
    if (isIgnorableGlobalError(msg)) return;
    if (isChunkOrModuleLoadError(err) && triggerGuardedHardReload()) return;

    const rootEl = document.getElementById('root');
    const rootIsEmpty = !rootEl || rootEl.childElementCount === 0;
    if (!window.__ADOR_APP_MOUNTED__ || rootIsEmpty) {
      renderFatalRecoveryFallback(err);
    }
  });

  // Global unhandled promise rejection guard
  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    const msg = String((reason as Error | undefined)?.message || reason || '');
    if (isIgnorableGlobalError(msg)) return;
    if (isChunkOrModuleLoadError(reason) && triggerGuardedHardReload()) return;

    const rootEl = document.getElementById('root');
    const rootIsEmpty = !rootEl || rootEl.childElementCount === 0;
    if (!window.__ADOR_APP_MOUNTED__ || rootIsEmpty) {
      renderFatalRecoveryFallback(reason);
    }
  });
}

// 1. Defensive DOM Reconciliation Guard against third-party DOM mutations (Google Translate, autofill extensions, rapid portal/modal unmounts)
// Prevents fatal "NotFoundError: Failed to execute 'removeChild' on 'Node': The node to be removed is not a child of this node"
if (typeof window !== 'undefined' && typeof Node !== 'undefined' && Node.prototype) {
  const originalRemoveChild = Node.prototype.removeChild;
  Node.prototype.removeChild = function <T extends Node>(child: T): T {
    if (child && child.parentNode !== this) {
      if (child.parentNode) {
        return originalRemoveChild.call(child.parentNode, child) as T;
      }
      return child;
    }
    return originalRemoveChild.apply(this, arguments as unknown as [Node]) as T;
  };

  const originalInsertBefore = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function <T extends Node>(newNode: T, referenceNode: Node | null): T {
    if (referenceNode && referenceNode.parentNode !== this) {
      return this.appendChild(newNode) as T;
    }
    return originalInsertBefore.apply(this, arguments as unknown as [Node, Node | null]) as T;
  };

  // 2. Hydrate & normalize WordPress Plugin Configuration so ajaxUrl and restUrl dynamically resolve against window.location.origin
  try {
    const win = window as unknown as { ADOR_WP_CONFIG?: Record<string, unknown> };
    const wpMeta = document.querySelector('meta[name="ador-wp-config"]');
    if (wpMeta) {
      const content = wpMeta.getAttribute('content');
      if (content) {
        win.ADOR_WP_CONFIG = {
          ...(win.ADOR_WP_CONFIG || {}),
          ...JSON.parse(content),
        };
      }
    }
    if (win.ADOR_WP_CONFIG && window.location && window.location.origin) {
      const origin = window.location.origin;
      const rewriteToActiveOrigin = (rawUrl: unknown, fallbackPath: string): string => {
        if (typeof rawUrl === 'string' && rawUrl.trim()) {
          try {
            const parsed = new URL(rawUrl, origin);
            return `${origin}${parsed.pathname}${parsed.search}`;
          } catch {
            // Fall through to fallbackPath
          }
        }
        return `${origin}${fallbackPath}`;
      };
      win.ADOR_WP_CONFIG.ajaxUrl = rewriteToActiveOrigin(win.ADOR_WP_CONFIG.ajaxUrl, '/wp-admin/admin-ajax.php');
      win.ADOR_WP_CONFIG.restUrl = rewriteToActiveOrigin(win.ADOR_WP_CONFIG.restUrl, '/wp-json/adortutorial/v1/').replace(/\/?$/, '/');
      win.ADOR_WP_CONFIG.syncUrl = rewriteToActiveOrigin(win.ADOR_WP_CONFIG.syncUrl, '/wp-json/adortutorial/v1/sync');
      if (win.ADOR_WP_CONFIG.siteUrl) {
        win.ADOR_WP_CONFIG.siteUrl = rewriteToActiveOrigin(win.ADOR_WP_CONFIG.siteUrl, '/');
      }
      if (win.ADOR_WP_CONFIG.pluginUrl) {
        win.ADOR_WP_CONFIG.pluginUrl = rewriteToActiveOrigin(win.ADOR_WP_CONFIG.pluginUrl, '/wp-content/plugins/ador-tutorial-portal/');
      }
      if (win.ADOR_WP_CONFIG.appBaseUrl) {
        win.ADOR_WP_CONFIG.appBaseUrl = rewriteToActiveOrigin(win.ADOR_WP_CONFIG.appBaseUrl, '/wp-content/plugins/ador-tutorial-portal/');
      }
    }

    // 3. Same-Origin Fetch Guard: rewrite any www.adortutorial.com <-> adortutorial.com URL mismatch to window.location.origin and attach credentials: 'same-origin'
    if (typeof window.fetch === 'function') {
      const nativeFetch = window.fetch.bind(window);
      window.fetch = function (input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
        let nextInput = input;
        if (typeof input === 'string' && window.location && window.location.origin) {
          try {
            const parsed = new URL(input, window.location.origin);
            const activeHost = window.location.hostname.replace(/^www\./i, '').toLowerCase();
            const targetHost = parsed.hostname.replace(/^www\./i, '').toLowerCase();
            if (
              (activeHost && activeHost === targetHost && parsed.origin !== window.location.origin) ||
              (/^(www\.)?adortutorial\.com$/i.test(parsed.hostname) && /^(www\.)?adortutorial\.com$/i.test(window.location.hostname))
            ) {
              nextInput = `${window.location.origin}${parsed.pathname}${parsed.search}`;
            }
          } catch {
            // Keep original input
          }
        }
        const nextInit: RequestInit = {
          credentials: 'same-origin',
          ...(init || {}),
        };
        return nativeFetch(nextInput, nextInit);
      };
    }
  } catch {
    // Ignore malformed meta config
  }
}

function mountApplication(): void {
  try {
    let rootEl = document.getElementById('root');
    if (!rootEl && document.body) {
      rootEl = document.createElement('div');
      rootEl.id = 'root';
      document.body.appendChild(rootEl);
    }
    if (!rootEl) {
      renderFatalRecoveryFallback(new Error('MISSING_ROOT_NODE'));
      return;
    }

    createRoot(rootEl).render(
      <StrictMode>
        <ErrorBoundary>
          <App />
        </ErrorBoundary>
      </StrictMode>,
    );
    window.__ADOR_APP_MOUNTED__ = true;
  } catch (err) {
    renderFatalRecoveryFallback(err);
  }
}

if (typeof document !== 'undefined' && document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountApplication, { once: true });
} else {
  mountApplication();
}
