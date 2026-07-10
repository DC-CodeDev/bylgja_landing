import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  SPRING_GENTLE,
  SPRING_SNAPPY,
  Tooltip,
  createSpringSolver,
  useFade,
  useFadeScale,
  useModalBackdrop,
  useModalPanel,
  usePressable,
  useSelectedHighlight,
  useSpring,
  type SpringSolverConfig,
} from "bylgja";
import "bylgja/variants/tooltip.css";

/* ------------------------------------------------------------------ */
/* Utilidades locales de la landing                                    */
/* ------------------------------------------------------------------ */

type SpringTokenName = "gentle" | "snappy";

const SPRING_TOKENS: Record<SpringTokenName, SpringSolverConfig> = {
  gentle: SPRING_GENTLE,
  snappy: SPRING_SNAPPY,
};

/**
 * Revela una sección al entrar en viewport. El propio reveal es Bylgja:
 * useSpring escribe --spring-progress y el CSS lo mapea a opacidad y
 * desplazamiento. El elemento nunca se desmonta, así que no hay saltos
 * de layout al hacer scroll.
 */
function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const [inView, setInView] = useState(false);
  const ref = useSpring<HTMLDivElement>(inView ? 1 : 0, SPRING_GENTLE, 0);

  useEffect(() => {
    const element = ref.current;
    if (!element) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  return (
    <div ref={ref} className={`reveal${className ? ` ${className}` : ""}`}>
      {children}
    </div>
  );
}

function SectionHeading({
  index,
  title,
  children,
}: {
  index: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <header className="section-heading">
      <p className="eyebrow">
        <span className="eyebrow-index">{index}</span>
        {title}
      </p>
      {children}
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* Hero                                                                */
/* ------------------------------------------------------------------ */

/** Un punto de la onda del hero: su entrada es un spring real de Bylgja. */
function WaveDot({ delay, token }: { delay: number; token: SpringSolverConfig }) {
  const [raised, setRaised] = useState(false);
  const ref = useSpring<HTMLSpanElement>(raised ? 1 : 0, token, 0);

  useEffect(() => {
    const timeout = window.setTimeout(() => setRaised(true), delay);
    return () => window.clearTimeout(timeout);
  }, [delay]);

  return <span ref={ref} className="wave-dot" aria-hidden="true" />;
}

function Hero() {
  const [ready, setReady] = useState(false);
  const titleRef = useSpring<HTMLDivElement>(ready ? 1 : 0, SPRING_GENTLE, 0);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setReady(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  return (
    <header className="hero">
      <div ref={titleRef} className="hero-body">
        <p className="eyebrow hero-eyebrow">Yggdrasil Suite · Infraestructura de motion</p>
        <h1 className="hero-title">Bylgja</h1>
        <p className="hero-lede">
          Librería de motion físico para la Yggdrasil Suite. Springs resueltos por
          integración numérica real, entrada y salida coordinadas con el ciclo de vida
          de React, y cero dependencias externas de animación.
        </p>
        <p className="hero-meta">
          euler semi-implícito · paso fijo 1/120 s · typescript · sin dependencias
        </p>
      </div>
      <div className="hero-wave" role="presentation">
        {Array.from({ length: 9 }, (_, i) => (
          <WaveDot key={i} delay={340 + i * 70} token={SPRING_SNAPPY} />
        ))}
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* 01 — Spring físico puro                                             */
/* ------------------------------------------------------------------ */

function SpringSection() {
  const [atEnd, setAtEnd] = useState(false);
  const [tokenName, setTokenName] = useState<SpringTokenName>("gentle");
  const token = SPRING_TOKENS[tokenName];
  const dotRef = useSpring<HTMLDivElement>(atEnd ? 1 : 0, token, atEnd ? 1 : 0);

  return (
    <section className="section" id="spring">
      <Reveal>
        <SectionHeading index="01" title="Spring físico puro">
          <h2>Dos tokens, una sola física</h2>
          <p className="section-copy">
            El movimiento no es una curva de easing predefinida: es un sistema
            masa–resorte–amortiguador integrado en tiempo real. <code>SPRING_GENTLE</code>{" "}
            y <code>SPRING_SNAPPY</code> son solo dos configuraciones del mismo solver.
            Cambiá el token en vivo y empujá el punto.
          </p>
        </SectionHeading>

        <div className="panel">
          <div className="panel-controls">
            <div className="segmented" role="group" aria-label="Token de spring">
              {(Object.keys(SPRING_TOKENS) as SpringTokenName[]).map((name) => (
                <button
                  key={name}
                  type="button"
                  className="segmented-option"
                  data-active={tokenName === name}
                  onClick={() => setTokenName(name)}
                >
                  {name === "gentle" ? "SPRING_GENTLE" : "SPRING_SNAPPY"}
                </button>
              ))}
            </div>
            <p className="mono-readout">
              k&nbsp;{token.stiffness} · c&nbsp;{token.damping} · m&nbsp;{token.mass}
            </p>
          </div>

          <button
            type="button"
            className="spring-track"
            aria-pressed={atEnd}
            aria-label="Impulsar el punto al otro extremo"
            onClick={() => setAtEnd((value) => !value)}
          >
            <span className="spring-rail" aria-hidden="true" />
            <div ref={dotRef} className="spring-dot" aria-hidden="true" />
          </button>
          <p className="panel-hint">Clic en la pista para impulsar el punto.</p>
        </div>
      </Reveal>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 02 — fade y fadeScale                                               */
/* ------------------------------------------------------------------ */

/** Sonda real de montaje: sus efectos solo corren si el nodo existe en el árbol. */
function DomProbe({ onChange }: { onChange: (mounted: boolean) => void }) {
  useEffect(() => {
    onChange(true);
    return () => onChange(false);
  }, [onChange]);
  return null;
}

function useEventLog(): [string[], (entry: string) => void] {
  const [log, setLog] = useState<string[]>([]);
  const push = useCallback((entry: string) => {
    const stamp = new Date().toLocaleTimeString("es-UY", { hour12: false });
    setLog((previous) => [...previous.slice(-3), `${stamp}  ${entry}`]);
  }, []);
  return [log, push];
}

function PresenceCard({
  label,
  variant,
}: {
  label: string;
  variant: "fade" | "fadeScale";
}) {
  const [show, setShow] = useState(true);
  const [mounted, setMounted] = useState(true);
  const [log, pushLog] = useEventLog();

  const onProbeChange = useCallback(
    (isMounted: boolean) => {
      setMounted(isMounted);
      pushLog(isMounted ? "montado en el DOM" : "desmontado del DOM");
    },
    [pushLog],
  );

  const onSettled = useCallback(() => {
    pushLog("spring asentado");
  }, [pushLog]);

  const fade = useFade({
    show,
    className: "presence-chip",
    onSettled,
  });
  const fadeScale = useFadeScale({
    show,
    className: "presence-chip",
    onSettled,
  });
  const binding = variant === "fade" ? fade : fadeScale;

  const content = (
    <>
      <DomProbe onChange={onProbeChange} />
      <span className="presence-chip-label">{label}</span>
    </>
  );

  return (
    <div className="presence-card">
      <div className="presence-card-top">
        <p className="mono-readout">{variant === "fade" ? "useFade" : "useFadeScale"}</p>
        <span className="dom-indicator" data-mounted={mounted}>
          {mounted ? "en el DOM" : "fuera del DOM"}
        </span>
      </div>

      <div className="presence-stage">{binding.render(content)}</div>

      <button
        type="button"
        className="button"
        onClick={() => {
          pushLog(show ? "salida iniciada" : "entrada iniciada");
          setShow((value) => !value);
        }}
      >
        {show ? "Ocultar" : "Mostrar"}
      </button>

      <ul className="event-log" aria-live="polite">
        {log.map((entry, index) => (
          <li key={`${entry}-${index}`}>{entry}</li>
        ))}
      </ul>
    </div>
  );
}

function PresenceSection() {
  return (
    <section className="section" id="presence">
      <Reveal>
        <SectionHeading index="02" title="fade · fadeScale">
          <h2>La salida espera al spring</h2>
          <p className="section-copy">
            Ocultar no es <code>display: none</code>. El elemento anima su salida y
            recién cuando el spring se asienta, React lo desmonta de verdad. El
            indicador de la derecha lee el estado real del árbol, no el estado visual.
          </p>
        </SectionHeading>

        <div className="panel presence-grid">
          <PresenceCard label="fade" variant="fade" />
          <PresenceCard label="fadeScale" variant="fadeScale" />
        </div>
      </Reveal>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 03 — Modal                                                          */
/* ------------------------------------------------------------------ */

function ModalSection() {
  const [open, setOpen] = useState(false);
  const openButton = usePressable<HTMLButtonElement>();
  const backdrop = useModalBackdrop({ show: open, className: "demo-backdrop" });
  const panel = useModalPanel({ show: open, className: "demo-panel" });

  useEffect(() => {
    if (!open) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <section className="section" id="modal">
      <Reveal>
        <SectionHeading index="03" title="modalBackdrop · modalPanel">
          <h2>Un modal real, no una maqueta</h2>
          <p className="section-copy">
            Backdrop y panel son dos springs independientes coordinados por{" "}
            <code>Presence</code>: el panel entra con un leve desplazamiento y escala, y
            al cerrar ambos completan su salida antes de abandonar el DOM. Cerrá con
            clic afuera o con Escape.
          </p>
        </SectionHeading>

        <div className="panel panel-center">
          <button
            {...openButton}
            type="button"
            className={`${openButton.className} button button-accent`}
            onClick={() => setOpen(true)}
          >
            Abrir modal
          </button>
        </div>
      </Reveal>

      {backdrop.render(
        <button
          type="button"
          className="backdrop-hit"
          aria-label="Cerrar modal"
          onClick={() => setOpen(false)}
        />,
      )}
      <div className="modal-layer" aria-hidden={!open}>
        {panel.render(
          <div className="modal-content" role="dialog" aria-modal="true" aria-label="Demo de modal">
            <p className="eyebrow">bylgja / modal</p>
            <h3>Coordinado por Presence</h3>
            <p>
              Este panel usa <code>useModalPanel</code> con <code>SPRING_GENTLE</code>.
              El backdrop es otro spring con la misma vida útil: ninguno desaparece de
              golpe.
            </p>
            <button type="button" className="button" onClick={() => setOpen(false)}>
              Cerrar
            </button>
          </div>,
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 04 — Tooltip                                                        */
/* ------------------------------------------------------------------ */

function TooltipSection() {
  return (
    <section className="section" id="tooltip">
      <Reveal>
        <SectionHeading index="04" title="tooltip">
          <h2>Contexto que acompaña al gesto</h2>
          <p className="section-copy">
            <code>Tooltip</code> coordina presencia, spring, accesibilidad y posición
            desde un portal. Hover y foco comparten el mismo gesto; la superficie,
            en cambio, sigue siendo enteramente de quien la consume.
          </p>
        </SectionHeading>

        <div className="panel tooltip-demo">
          <div className="tooltip-stage" aria-label="Demo de ubicaciones de tooltip">
            <Tooltip content="Guardar cambios" placement="top" className="tooltip-content">
              <button type="button" className="tooltip-trigger tooltip-trigger-top">Guardar</button>
            </Tooltip>
            <Tooltip content="Copiar al portapapeles" placement="left" className="tooltip-content">
              <button type="button" className="tooltip-trigger tooltip-trigger-left">Copiar</button>
            </Tooltip>
            <span className="tooltip-center" aria-hidden="true">contexto</span>
            <Tooltip content="Abrir configuración" placement="right" className="tooltip-content">
              <button type="button" className="tooltip-trigger tooltip-trigger-right">Configuración</button>
            </Tooltip>
            <Tooltip content="Eliminar borrador" placement="bottom" className="tooltip-content">
              <button type="button" className="tooltip-trigger tooltip-trigger-bottom">Eliminar</button>
            </Tooltip>
          </div>
          <p className="panel-hint">
            Probalo con mouse o Tab; Escape lo cierra. El portal recalcula al hacer
            scroll o cambiar el tamaño del viewport.
          </p>
        </div>

        <pre className="code-block tooltip-code">
          <code>{`import { Tooltip } from "bylgja";
import "bylgja/variants/tooltip.css";

<Tooltip content="Guardar cambios" placement="top">
  <button type="button">Guardar</button>
</Tooltip>`}</code>
        </pre>
      </Reveal>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 05 — Pressable                                                      */
/* ------------------------------------------------------------------ */

function PressableSection() {
  const pill = usePressable<HTMLButtonElement>();
  const circle = usePressable<HTMLButtonElement>();
  const card = usePressable<HTMLButtonElement>();

  return (
    <section className="section" id="pressable">
      <Reveal>
        <SectionHeading index="05" title="pressable">
          <h2>Presión con masa</h2>
          <p className="section-copy">
            <code>usePressable</code> comprime el elemento con{" "}
            <code>SPRING_SNAPPY</code> mientras está presionado y lo suelta con la
            misma física. Mantené presionado para sentir la diferencia con una
            transición CSS.
          </p>
        </SectionHeading>

        <div className="panel pressable-row">
          <button
            {...pill}
            type="button"
            className={`${pill.className} press-shape press-pill`}
          >
            Acción primaria
          </button>
          <button
            {...circle}
            type="button"
            className={`${circle.className} press-shape press-circle`}
            aria-label="Botón circular de demo"
          >
            ◈
          </button>
          <button
            {...card}
            type="button"
            className={`${card.className} press-shape press-card`}
          >
            <span className="press-card-title">Tarjeta presionable</span>
            <span className="press-card-sub">mismo hook, otra forma</span>
          </button>
        </div>
      </Reveal>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 06 — selectedHighlight                                              */
/* ------------------------------------------------------------------ */

const SUITE_FILES = [
  { name: "muninn-notas.md", meta: "hace 2 h" },
  { name: "huginn-canvas.tsx", meta: "ayer" },
  { name: "mimir-consulta.sql", meta: "hace 3 d" },
  { name: "heimdall-alertas.ts", meta: "hace 5 d" },
  { name: "bifrost-rutas.json", meta: "hace 1 sem" },
] as const;

function HighlightItem({
  name,
  meta,
  selected,
  onSelect,
}: {
  name: string;
  meta: string;
  selected: boolean;
  onSelect: () => void;
}) {
  const highlight = useSelectedHighlight<HTMLButtonElement>({
    selected,
    className: "file-item",
  });

  return (
    <button {...highlight} type="button" onClick={onSelect} aria-pressed={selected}>
      <span className="file-dot" aria-hidden="true" />
      <span className="file-name">{name}</span>
      <span className="file-meta">{meta}</span>
    </button>
  );
}

function HighlightSection() {
  const [selectedIndex, setSelectedIndex] = useState(0);

  return (
    <section className="section" id="highlight">
      <Reveal>
        <SectionHeading index="06" title="selectedHighlight">
          <h2>Selección que respira</h2>
          <p className="section-copy">
            El resaltado de selección no aparece: crece desde cero con un spring sobre{" "}
            <code>currentColor</code>. Un solo item activo a la vez, como la lista de
            archivos de Muninn.
          </p>
        </SectionHeading>

        <div className="panel file-list" role="listbox" aria-label="Archivos de la Suite">
          {SUITE_FILES.map((file, index) => (
            <HighlightItem
              key={file.name}
              name={file.name}
              meta={file.meta}
              selected={selectedIndex === index}
              onSelect={() => setSelectedIndex(index)}
            />
          ))}
        </div>
      </Reveal>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 07 — Sección técnica                                                */
/* ------------------------------------------------------------------ */

const CURVE_WIDTH = 560;
const CURVE_HEIGHT = 180;
const CURVE_DURATION = 1.1;

/**
 * Las curvas no están dibujadas a mano: se muestrean ejecutando el
 * SpringSolver real de Bylgja paso a paso, con el mismo timestep fijo
 * que usa el driver en producción.
 */
function sampleCurve(config: SpringSolverConfig): string {
  const solver = createSpringSolver(0, 1, config);
  const timestep = 1 / 120;
  const points: string[] = [];

  for (let t = 0; t <= CURVE_DURATION; t += timestep) {
    const { value } = solver.advance(timestep);
    const x = (t / CURVE_DURATION) * CURVE_WIDTH;
    const y = CURVE_HEIGHT - ((value + 0.08) / 1.24) * CURVE_HEIGHT;
    points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }

  return points.join(" ");
}

function TechnicalSection() {
  const gentleCurve = useMemo(() => sampleCurve(SPRING_GENTLE), []);
  const snappyCurve = useMemo(() => sampleCurve(SPRING_SNAPPY), []);
  const restY = CURVE_HEIGHT - (1.08 / 1.24) * CURVE_HEIGHT;

  return (
    <section className="section" id="motor">
      <Reveal>
        <SectionHeading index="07" title="El motor">
          <h2>Física, no coreografía</h2>
          <p className="section-copy">
            El núcleo es un solver de springs con integración de Euler semi-implícito y
            paso de tiempo fijo: el resultado es determinista e independiente del
            framerate. Estas curvas no son ilustraciones — se muestrearon ejecutando el
            solver real en esta misma página.
          </p>
        </SectionHeading>

        <div className="panel">
          <svg
            className="curve-plot"
            viewBox={`0 0 ${CURVE_WIDTH} ${CURVE_HEIGHT}`}
            role="img"
            aria-label="Curvas de respuesta de SPRING_GENTLE y SPRING_SNAPPY"
          >
            <line
              x1="0"
              y1={restY}
              x2={CURVE_WIDTH}
              y2={restY}
              className="curve-rest"
            />
            <polyline points={gentleCurve} className="curve curve-gentle" />
            <polyline points={snappyCurve} className="curve curve-snappy" />
          </svg>
          <div className="curve-legend">
            <span className="legend-item legend-gentle">SPRING_GENTLE</span>
            <span className="legend-item legend-snappy">SPRING_SNAPPY</span>
            <span className="legend-item legend-rest">reposo</span>
          </div>
          <p className="panel-hint">
            Respeta <code>prefers-reduced-motion</code>: con la preferencia activa, cada
            spring salta directo a su estado final.
          </p>
        </div>
      </Reveal>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 08 — Cierre                                                         */
/* ------------------------------------------------------------------ */

function ClosingSection() {
  return (
    <section className="section" id="uso">
      <Reveal>
        <SectionHeading index="08" title="Uso">
          <h2>Un paquete, una importación</h2>
        </SectionHeading>

        <div className="panel">
          <pre className="code-block">
            <code>{`npm install bylgja

import { useSpring, usePressable, SPRING_SNAPPY } from "bylgja";
import "bylgja/variants/pressable.css";`}</code>
          </pre>
          <p className="panel-hint">
            Peer dependency: React 18 o 19. Nada más — todo el movimiento de esta
            página salió de Bylgja.
          </p>
        </div>
      </Reveal>

      <footer className="footer">
        <p className="eyebrow">Bylgja · Yggdrasil Suite</p>
        <p className="footer-siblings">muninn · huginn · ygg · mimir · heimdall · bifrost</p>
      </footer>
    </section>
  );
}

/* ------------------------------------------------------------------ */

export default function App() {
  return (
    <main className="page">
      <Hero />
      <SpringSection />
      <PresenceSection />
      <ModalSection />
      <TooltipSection />
      <PressableSection />
      <HighlightSection />
      <TechnicalSection />
      <ClosingSection />
    </main>
  );
}
