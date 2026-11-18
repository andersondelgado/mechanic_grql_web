import React, { useState, useRef, useEffect, useCallback } from "react";
import { env } from "../../config/env.config";

export default function GrqlChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [cacheBuster, setCacheBuster] = useState(Date.now());

  const modalRef = useRef<HTMLDivElement>(null);
  const dragStartOffset = useRef({ x: 0, y: 0 });
  const activePointerId = useRef<number | null>(null);

  const rawUrl = env.grqlChatWidgetUrl ||
    "https://db-grql.com/chat-widget.html?api=https://db-grql.com/api&db=GestionTallerProd";

  const chatUrl = rawUrl.includes("?")
    ? `${rawUrl}&_t=${cacheBuster}`
    : `${rawUrl}?_t=${cacheBuster}`;

  const toggleChat = () => {
    if (isOpen) {
      setIsOpen(false);
      setIsMaximized(false);
      setPosition(null);
    } else {
      setIsOpen(true);
      setIsMinimized(false);
      setIsLoading(true);
    }
  };

  const reloadIframe = () => {
    setIsLoading(true);
    setCacheBuster(Date.now());
  };

  const openInNewTab = () => {
    window.open(rawUrl, "_blank", "noopener,noreferrer");
  };

  const onHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isMaximized) return;
    if ((e.target as HTMLElement).closest("button")) return;

    activePointerId.current = e.pointerId;
    setIsDragging(true);

    if (modalRef.current) {
      const rect = modalRef.current.getBoundingClientRect();
      dragStartOffset.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
  };

  const onHeaderPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || activePointerId.current !== e.pointerId) return;
    const newX = Math.max(10, Math.min(window.innerWidth - 320, e.clientX - dragStartOffset.current.x));
    const newY = Math.max(10, Math.min(window.innerHeight - 80, e.clientY - dragStartOffset.current.y));
    setPosition({ x: newX, y: newY });
  };

  const onHeaderPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current === e.pointerId) {
      setIsDragging(false);
      activePointerId.current = null;
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {}
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
        setPosition(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const windowStyle: React.CSSProperties = isMaximized
    ? {
        position: "fixed",
        top: 24,
        left: 24,
        right: 24,
        bottom: 24,
        width: "calc(100vw - 48px)",
        height: "calc(100vh - 48px)",
        zIndex: 1050,
      }
    : position
    ? {
        position: "fixed",
        top: position.y,
        left: position.x,
        width: 440,
        height: 620,
        zIndex: 1050,
      }
    : {
        position: "fixed",
        bottom: 90,
        right: 24,
        width: 440,
        height: 620,
        zIndex: 1050,
      };

  return (
    <>
      {/* Floating Action Button (FAB) */}
      <div className={`fixed bottom-6 right-6 z-40 transition-transform duration-300 ${isOpen ? "scale-95" : "scale-100"}`}>
        <button
          type="button"
          onClick={toggleChat}
          className="flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-gradient-to-r from-blue-700 via-indigo-700 to-cyan-600 text-white font-medium text-xs shadow-xl shadow-blue-900/30 hover:shadow-blue-900/50 hover:-translate-y-0.5 transition-all border border-white/20 select-none"
          title={isOpen ? "Cerrar Chat Transversal" : "Abrir Chat Transversal gRQL"}
        >
          <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center text-sm flex-shrink-0">
            {isOpen ? "✕" : "💬"}
          </div>
          {!isOpen && (
            <div className="flex flex-col text-left">
              <span className="font-bold text-xs leading-none">Chat Transversal</span>
              <span className="text-[10px] text-blue-200 mt-0.5">gRQL Live Copilot</span>
            </div>
          )}
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse ml-0.5" title="En línea" />
        </button>
      </div>

      {/* Backdrop for Maximized Mode */}
      {isOpen && isMaximized && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[1045]"
          onClick={() => setIsMaximized(false)}
        />
      )}

      {/* Chat Window Container */}
      {isOpen && (
        <div
          ref={modalRef}
          style={windowStyle}
          className="max-w-[calc(100vw-32px)] max-h-[calc(100vh-100px)] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100 font-sans"
        >
          {/* Draggable Header */}
          <div
            onPointerDown={onHeaderPointerDown}
            onPointerMove={onHeaderPointerMove}
            onPointerUp={onHeaderPointerUp}
            onPointerCancel={onHeaderPointerUp}
            onDoubleClick={() => setIsMaximized(!isMaximized)}
            className="bg-slate-800/90 px-4 py-3 flex items-center justify-between border-b border-slate-700/70 select-none cursor-grab active:cursor-grabbing"
            title={isMaximized ? "" : "Arrastra para mover o doble clic para maximizar"}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {!isMaximized && (
                <div className="text-slate-500 flex items-center">
                  <svg width="10" height="18" viewBox="0 0 10 18" fill="none">
                    <circle cx="3" cy="3" r="1.5" fill="currentColor"/>
                    <circle cx="7" cy="3" r="1.5" fill="currentColor"/>
                    <circle cx="3" cy="9" r="1.5" fill="currentColor"/>
                    <circle cx="7" cy="9" r="1.5" fill="currentColor"/>
                    <circle cx="3" cy="15" r="1.5" fill="currentColor"/>
                    <circle cx="7" cy="15" r="1.5" fill="currentColor"/>
                  </svg>
                </div>
              )}
              <div className="w-8 h-8 rounded-lg bg-blue-600/30 border border-blue-500/30 flex items-center justify-center text-sm flex-shrink-0 relative">
                🔧
                <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 border border-slate-800" />
              </div>
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="font-bold text-xs text-white truncate">Chat Transversal</h3>
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 font-mono font-semibold uppercase border border-blue-500/30">
                    Taller 360
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                  <span className="text-emerald-400 font-semibold">● En Línea</span>
                  <span>•</span>
                  <span>Motor gRQL</span>
                </p>
              </div>
            </div>

            {/* Header Action Buttons */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={reloadIframe}
                className="w-7 h-7 rounded-md text-slate-400 hover:text-white hover:bg-slate-700/60 flex items-center justify-center text-xs transition"
                title="Recargar conversación"
              >
                ↻
              </button>
              <button
                type="button"
                onClick={openInNewTab}
                className="w-7 h-7 rounded-md text-slate-400 hover:text-white hover:bg-slate-700/60 flex items-center justify-center text-xs transition"
                title="Abrir en pestaña nueva"
              >
                ↗
              </button>
              <button
                type="button"
                onClick={() => setIsMaximized(!isMaximized)}
                className="w-7 h-7 rounded-md text-slate-400 hover:text-white hover:bg-slate-700/60 hidden sm:flex items-center justify-center text-xs transition"
                title={isMaximized ? "Restaurar tamaño" : "Maximizar"}
              >
                {isMaximized ? "❐" : "□"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setPosition(null);
                }}
                className="w-7 h-7 rounded-md text-slate-400 hover:text-white hover:bg-red-600 flex items-center justify-center text-xs transition ml-1"
                title="Cerrar chat"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Iframe Body */}
          <div className="flex-1 relative bg-slate-950 flex overflow-hidden">
            {isLoading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-900 z-10">
                <div className="w-8 h-8 rounded-full border-2 border-slate-700 border-t-blue-500 animate-spin" />
                <p className="text-xs text-slate-400 font-mono">Conectando con el asistente de Taller 360...</p>
              </div>
            )}
            <iframe
              src={chatUrl}
              onLoad={() => setIsLoading(false)}
              className={`w-full h-full border-0 transition-opacity duration-300 ${isLoading ? "opacity-0" : "opacity-100"}`}
              allow="microphone; camera; clipboard-read; clipboard-write"
              sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-modals"
              title="Chat Transversal de Taller 360"
            />
          </div>
        </div>
      )}
    </>
  );
}
