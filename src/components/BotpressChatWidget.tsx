import { useEffect, useRef } from 'react';
import gsap from 'gsap';

const BOTPRESS_BASE_URL = 'https://vdk-viber-runtime-prod.bot.botpress.host';
const BOTPRESS_BOT_ID = 'd90d0c13-4275-4f48-b222-8488272cac18';
const BOTPRESS_SCRIPT_URL = `${BOTPRESS_BASE_URL}/edge/webchat.js`;
const BOTPRESS_CONFIG_URL = `${BOTPRESS_BASE_URL}/edge/bots/${BOTPRESS_BOT_ID}/config`;
const BOTPRESS_SCRIPT_ID = 'botpress-vdk-edge-script';
const CUSTOM_CHATBOT_LOGO_PATH = '/assets/aistudio/chatbot_logo_transparent.png';

interface VdkEdgeMountInstance {
  open?: () => void;
  close?: () => void;
  destroy?: () => void;
}

interface BotpressWebchatConfig {
  botName?: string;
  avatarUrl?: string;
  [key: string]: unknown;
}

declare global {
  interface Window {
    VdkEdgeWebchat?: {
      mount: (
        options: Record<string, unknown>
      ) => Promise<VdkEdgeMountInstance> | VdkEdgeMountInstance;
    };
  }
}

let scriptLoadPromise: Promise<void> | null = null;
let configFetchPromise: Promise<BotpressWebchatConfig> | null = null;

function loadBotpressScriptOnce(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.VdkEdgeWebchat) return Promise.resolve();
  if (scriptLoadPromise) return scriptLoadPromise;

  scriptLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.getElementById(BOTPRESS_SCRIPT_ID) as HTMLScriptElement | null;
    if (existing) {
      if (window.VdkEdgeWebchat) {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => reject(new Error('Botpress script failed to load')),
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.id = BOTPRESS_SCRIPT_ID;
    script.src = BOTPRESS_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptLoadPromise = null;
      reject(new Error('Botpress script failed to load'));
    };
    document.head.appendChild(script);
  });

  return scriptLoadPromise;
}

function fetchBotpressConfigOnce(): Promise<BotpressWebchatConfig> {
  if (configFetchPromise) return configFetchPromise;

  configFetchPromise = fetch(BOTPRESS_CONFIG_URL)
    .then((res) => {
      if (!res.ok) throw new Error('Botpress config fetch failed');
      return res.json();
    })
    .then((data) => (data?.webchat && typeof data.webchat === 'object' ? data.webchat : {}))
    .catch((err) => {
      configFetchPromise = null;
      throw err;
    });

  return configFetchPromise;
}

function attachMotionGraphicsToLauncher(launcher: HTMLElement): () => void {
  const existing = launcher.querySelector('.bp-launcher-motion-layer');
  if (existing) existing.remove();

  const layer = document.createElement('span');
  layer.className = 'bp-launcher-motion-layer';
  layer.setAttribute('aria-hidden', 'true');

  const wave1 = document.createElement('span');
  wave1.className =
    'wa-wave-ring pointer-events-none absolute inset-0 rounded-full border border-[#C8F35B]/45';
  const wave2 = document.createElement('span');
  wave2.className =
    'wa-wave-ring-delayed pointer-events-none absolute inset-0 rounded-full border border-[#C9B99B]/35';

  const svgNs = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNs, 'svg');
  svg.setAttribute('viewBox', '0 0 56 56');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'pointer-events-none absolute inset-0 h-full w-full');

  const circle = document.createElementNS(svgNs, 'circle');
  circle.setAttribute('cx', '28');
  circle.setAttribute('cy', '28');
  circle.setAttribute('r', '25');
  circle.setAttribute('stroke', '#C8F35B');
  circle.setAttribute('stroke-width', '1.4');
  circle.setAttribute('stroke-dasharray', '11 6 5 6');
  circle.setAttribute('stroke-linecap', 'round');
  circle.setAttribute('stroke-opacity', '0.82');

  const tooltip = document.createElement('span');
  tooltip.className = 'bp-launcher-tooltip';
  const dot = document.createElement('span');
  dot.className = 'bp-launcher-tooltip-dot';
  const label = document.createElement('span');
  label.textContent = 'Chat with us';
  tooltip.append(dot, label);

  svg.appendChild(circle);
  layer.append(wave1, wave2, svg, tooltip);
  launcher.appendChild(layer);

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = window.matchMedia('(pointer: coarse)').matches;

  let orbitTween: gsap.core.Tween | undefined;
  let entranceTween: gsap.core.Tween | undefined;
  let cleanupMagnetic: (() => void) | undefined;

  if (!reduced) {
    entranceTween = gsap.fromTo(
      launcher,
      { y: 20, scale: 0.88, opacity: 0 },
      { y: 0, scale: 1, opacity: 1, duration: 0.65, delay: 0.35, ease: 'power3.out' }
    );

    orbitTween = gsap.to(circle, {
      rotation: -360,
      transformOrigin: 'center center',
      duration: 15,
      repeat: -1,
      ease: 'none',
    });

    if (!coarse) {
      const xTo = gsap.quickTo(launcher, 'x', { duration: 0.32, ease: 'power3.out' });
      const yTo = gsap.quickTo(launcher, 'y', { duration: 0.32, ease: 'power3.out' });

      const onMove = (e: MouseEvent) => {
        const rect = launcher.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.14;
        const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.14;
        xTo(Math.max(-6, Math.min(6, dx)));
        yTo(Math.max(-5, Math.min(5, dy)));
      };

      const onLeave = () => {
        xTo(0);
        yTo(0);
      };

      launcher.addEventListener('mousemove', onMove);
      launcher.addEventListener('mouseleave', onLeave);
      cleanupMagnetic = () => {
        launcher.removeEventListener('mousemove', onMove);
        launcher.removeEventListener('mouseleave', onLeave);
      };
    }
  }

  return () => {
    entranceTween?.kill();
    orbitTween?.kill();
    cleanupMagnetic?.();
    layer.remove();
  };
}

interface BotpressChatWidgetProps {
  hidden?: boolean;
  modalActive?: boolean;
  onChatOpen?: () => void;
  onOpenStateChange?: (open: boolean) => void;
}

export function BotpressChatWidget({
  hidden = false,
  modalActive = false,
  onChatOpen,
  onOpenStateChange,
}: BotpressChatWidgetProps) {
  const instanceRef = useRef<VdkEdgeMountInstance | null>(null);
  const rootElRef = useRef<HTMLElement | null>(null);
  const onChatOpenRef = useRef(onChatOpen);
  const onOpenStateChangeRef = useRef(onOpenStateChange);

  useEffect(() => {
    onChatOpenRef.current = onChatOpen;
    onOpenStateChangeRef.current = onOpenStateChange;
  }, [onChatOpen, onOpenStateChange]);

  useEffect(() => {
    let cancelled = false;
    let cleanupMotion: (() => void) | undefined;
    let classObserver: MutationObserver | undefined;

    (async () => {
      try {
        const [, webchat] = await Promise.all([
          loadBotpressScriptOnce(),
          fetchBotpressConfigOnce(),
        ]);

        if (cancelled || !window.VdkEdgeWebchat) return;

        // Avoid duplicate mounted roots (e.g., StrictMode double mount)
        document.querySelectorAll('.vdk-edge.vdk-edge-mode-bubble').forEach((node) => node.remove());

        const absoluteLogoUrl = `${window.location.origin}${CUSTOM_CHATBOT_LOGO_PATH}`;

        const compactPanelCss = `
.vdk-edge.vdk-edge-mode-bubble.vdk-edge-left {
  --vdk-bubble-width: 288px;
  --vdk-bubble-height: 348px;
  --webchat-bubble-width: 288px;
  --webchat-bubble-height: 348px;
  --vdk-accent: #C8F35B;
  --vdk-accent-contrast: #0D0E10;
  --vdk-accent-icon: #0D0E10;
  --vdk-bg: #0D0E10;
  --vdk-transcript-bg: #0D0E10;
  --vdk-surface: #15171A;
  --vdk-surface-2: #1E2126;
  --vdk-text: #F3EFE7;
  --vdk-muted: #9C978E;
  --vdk-border: #26292E;
  --vdk-composer-surface: #15171A;
}
.vdk-edge.vdk-edge-mode-bubble.vdk-edge-left .vdk-edge-panel,
.vdk-edge.vdk-edge-mode-bubble.vdk-edge-left.vdk-edge-open .vdk-edge-panel {
  width: min(288px, calc(100vw - 32px)) !important;
  height: min(348px, calc(100dvh - 108px)) !important;
  max-width: 288px !important;
  max-height: 348px !important;
  border-radius: 18px !important;
  background: #0D0E10 !important;
  border: 1px solid #26292E !important;
}
.vdk-edge.vdk-edge-mode-bubble.vdk-edge-left.vdk-edge-state-welcome .vdk-edge-header-main {
  display: flex !important;
}
.vdk-edge.vdk-edge-mode-bubble.vdk-edge-left .vdk-edge-subtitle,
.vdk-edge.vdk-edge-mode-bubble.vdk-edge-left .vdk-edge-welcome-agent,
.vdk-edge.vdk-edge-mode-bubble.vdk-edge-left .vdk-edge-footer-sender,
.vdk-edge.vdk-edge-mode-bubble.vdk-edge-left .vdk-edge-composer-footer,
.vdk-edge.vdk-edge-mode-bubble.vdk-edge-left .vdk-edge-disclaimer {
  display: none !important;
}
.vdk-edge.vdk-edge-mode-bubble.vdk-edge-left .vdk-edge-messages {
  padding: 52px 10px 58px !important;
  gap: 6px !important;
}
.vdk-edge.vdk-edge-mode-bubble.vdk-edge-left .vdk-edge-row .vdk-edge-md,
.vdk-edge.vdk-edge-mode-bubble.vdk-edge-left .vdk-edge-row .vdk-edge-text {
  font-size: 12px !important;
  line-height: 1.42 !important;
}
.vdk-edge.vdk-edge-mode-bubble.vdk-edge-left .vdk-edge-bot .vdk-edge-bubble {
  background: #15171A !important;
  color: #F3EFE7 !important;
  border: 1px solid #26292E !important;
  border-radius: 12px 12px 12px 4px !important;
  padding: 7px 10px !important;
  max-width: 88% !important;
}
.vdk-edge.vdk-edge-mode-bubble.vdk-edge-left .vdk-edge-user .vdk-edge-bubble {
  background: #C8F35B !important;
  color: #0D0E10 !important;
  border: none !important;
  border-radius: 12px 12px 4px 12px !important;
  padding: 7px 10px !important;
  max-width: 85% !important;
}
.vdk-edge.vdk-edge-mode-bubble.vdk-edge-left .vdk-edge-bubble > .vdk-edge-md,
.vdk-edge.vdk-edge-mode-bubble.vdk-edge-left .vdk-edge-bubble > .vdk-edge-text {
  padding: 0 !important;
  border: none !important;
  background: transparent !important;
}
.vdk-edge.vdk-edge-mode-bubble.vdk-edge-left .vdk-edge-composer {
  min-height: 36px !important;
  margin: 0 10px 8px !important;
  border-radius: 12px !important;
}
.vdk-edge.vdk-edge-mode-bubble.vdk-edge-left .vdk-edge-composer-controls {
  min-height: 36px !important;
  padding: 3px 5px 3px 8px !important;
}
.vdk-edge.vdk-edge-mode-bubble.vdk-edge-left .vdk-edge-input {
  min-height: 28px !important;
  max-height: 76px !important;
  font-size: 12px !important;
  line-height: 18px !important;
  padding: 4px 4px 4px 2px !important;
}
.vdk-edge.vdk-edge-mode-bubble.vdk-edge-left .vdk-edge-composer-button,
.vdk-edge.vdk-edge-mode-bubble.vdk-edge-left .vdk-edge-voice-control,
.vdk-edge.vdk-edge-mode-bubble.vdk-edge-left .vdk-edge-voice-main,
.vdk-edge.vdk-edge-mode-bubble.vdk-edge-left .vdk-edge-send {
  width: 28px !important;
  height: 28px !important;
}
@media (max-width: 480px) {
  .vdk-edge.vdk-edge-mode-bubble.vdk-edge-left.vdk-edge-open .vdk-edge-panel {
    width: min(284px, calc(100vw - 24px)) !important;
    height: min(330px, calc(100dvh - 98px)) !important;
    max-width: 284px !important;
    max-height: 330px !important;
    border-radius: 16px !important;
  }
}
`;

        const mountPromise = Promise.resolve(
          window.VdkEdgeWebchat.mount({
            ...webchat,
            botName: 'ERA | Telca AI Assistant',
            color: '#C8F35B',
            mode: 'bubble',
            position: 'left',
            theme: 'dark',
            showProactive: false,
            fabImage: absoluteLogoUrl,
            customCss: [typeof webchat.customCss === 'string' ? webchat.customCss : '', compactPanelCss]
              .filter(Boolean)
              .join('\n'),
            fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
            baseUrl: BOTPRESS_BASE_URL,
            botId: BOTPRESS_BOT_ID,
          })
        );

        const rootNode = document.querySelector(
          '.vdk-edge.vdk-edge-mode-bubble.vdk-edge-left'
        ) as HTMLElement | null;
        rootElRef.current = rootNode;

        if (rootNode) {
          rootNode.style.setProperty('--vdk-bubble-width', '288px');
          rootNode.style.setProperty('--vdk-bubble-height', '348px');
          rootNode.style.setProperty('--webchat-bubble-width', '288px');
          rootNode.style.setProperty('--webchat-bubble-height', '348px');
          classObserver = new MutationObserver(() => {
            const isOpen = rootNode.classList.contains('vdk-edge-open');
            onOpenStateChangeRef.current?.(isOpen);
            if (isOpen) {
              onChatOpenRef.current?.();
            }
          });
          classObserver.observe(rootNode, { attributes: true, attributeFilter: ['class'] });

          const launcher = rootNode.querySelector('.vdk-edge-launcher') as HTMLElement | null;
          if (launcher) {
            cleanupMotion = attachMotionGraphicsToLauncher(launcher);
          }
        }

        const mounted = await mountPromise;
        if (cancelled) {
          mounted?.destroy?.();
          return;
        }
        instanceRef.current = mounted;
      } catch {
        // Non-blocking external chat widget load failure
      }
    })();

    return () => {
      cancelled = true;
      cleanupMotion?.();
      classObserver?.disconnect();
      instanceRef.current?.destroy?.();
      document.querySelectorAll('.vdk-edge.vdk-edge-mode-bubble').forEach((node) => node.remove());
      instanceRef.current = null;
      rootElRef.current = null;
      onOpenStateChangeRef.current?.(false);
    };
  }, []);

  // Toggle visibility smoothly when entering/exiting /admin or opening full-screen modals
  useEffect(() => {
    const rootNode = rootElRef.current;
    if (!rootNode) return;

    if (hidden) {
      rootNode.style.display = 'none';
    } else {
      rootNode.style.display = '';
      if (modalActive && !rootNode.classList.contains('vdk-edge-open')) {
        rootNode.style.opacity = '0';
        rootNode.style.pointerEvents = 'none';
      } else {
        rootNode.style.opacity = '1';
        rootNode.style.pointerEvents = '';
      }
    }
  }, [hidden, modalActive]);

  return null;
}
