"use client"

import React, { useRef, useState, useEffect, useLayoutEffect } from "react"
import { createPortal } from "react-dom"
import gsap from "gsap"
import { useGSAP } from "@gsap/react"

gsap.registerPlugin(useGSAP)
const useClientLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect

export interface RippleRevealWaveProps {
  color1?: string
  color2?: string
  color3?: string
  duration?: number
  staggerOverlap?: number
  ease?: string
  onComplete?: () => void
  onCovered?: () => void
  style?: React.CSSProperties
  className?: string
  children?: React.ReactNode
}

export function RippleRevealWave({
  color1 = "#171717", color2 = "#777777", color3 = "#d5d5d5",
  duration = 0.28, staggerOverlap = 0.22, ease = "power3.inOut",
  onComplete, onCovered, style, className, children,
}: RippleRevealWaveProps) {
  const [isComplete, setIsComplete] = useState(false)
  const [mounted, setMounted] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const layer1Ref = useRef<HTMLDivElement>(null)
  const layer2Ref = useRef<HTMLDivElement>(null)
  const layer3Ref = useRef<HTMLDivElement>(null)
  const callbacks = useRef({ onComplete, onCovered })
  callbacks.current = { onComplete, onCovered }

  useClientLayoutEffect(() => { setMounted(true) }, [])

  useGSAP(() => {
    if (!mounted) return
    const panel = panelRef.current
    const l1 = layer1Ref.current, l2 = layer2Ref.current, l3 = layer3Ref.current
    if (!panel || !l1 || !l2 || !l3) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      callbacks.current.onCovered?.()
      setIsComplete(true)
      callbacks.current.onComplete?.()
      return
    }
    const maxRadius = Math.ceil(Math.hypot(window.innerWidth, window.innerHeight)) * 1.2
    const circle = `circle(${maxRadius}px at 50% 0px)`
    gsap.set(l1, { clipPath: circle, WebkitClipPath: circle })
    gsap.set([l2, l3], { clipPath: "circle(0px at 50% 0px)", WebkitClipPath: "circle(0px at 50% 0px)" })
    const initialMask = "radial-gradient(circle at 50% 0px, transparent 0px, #000 1px)"
    panel.style.maskImage = initialMask
    panel.style.webkitMaskImage = initialMask
    gsap.set(containerRef.current, { opacity: 0 })
    const tl = gsap.timeline({ onComplete: () => {
      setIsComplete(true)
      callbacks.current.onComplete?.()
    } })
    tl.to(containerRef.current, { opacity: 1, duration: 0.05 }, 0)
    tl.call(() => callbacks.current.onCovered?.(), [], 0.05)
    tl.to(l2, { clipPath: circle, WebkitClipPath: circle, duration, ease }, 0.02)
    tl.to(l3, { clipPath: circle, WebkitClipPath: circle, duration, ease }, `-=${staggerOverlap}`)
    const holeObj = { value: 0 }
    tl.to(holeObj, { value: maxRadius, duration, ease, onUpdate: () => {
      const mask = `radial-gradient(circle at 50% 0px, transparent ${holeObj.value}px, #000 ${holeObj.value + 1}px)`
      panel.style.maskImage = mask
      panel.style.webkitMaskImage = mask
    } }, `-=${staggerOverlap}`)
    tl.to(containerRef.current, { opacity: 0, duration: 0.06 }, "-=0.06")
    return () => { tl.kill() }
  }, { scope: containerRef, dependencies: [mounted, color1, color2, color3, duration, staggerOverlap, ease], revertOnUpdate: true })

  if (isComplete || !mounted || typeof document === "undefined") return null
  return createPortal(
    <div ref={containerRef} className={className} aria-hidden="true" data-route-transition style={{
      position: "fixed", inset: 0, width: "100%", height: "100dvh", zIndex: 999999,
      pointerEvents: "none", opacity: 0, backgroundColor: "transparent", overflow: "hidden", ...style,
    }}>
      <div ref={panelRef} style={{ position: "absolute", inset: 0, willChange: "mask-image, -webkit-mask-image" }}>
        <div ref={layer1Ref} style={{ position: "absolute", inset: 0, backgroundColor: color1, willChange: "clip-path" }} />
        <div ref={layer2Ref} style={{ position: "absolute", inset: 0, backgroundColor: color2, clipPath: "circle(0px at 50% 0px)", WebkitClipPath: "circle(0px at 50% 0px)", willChange: "clip-path" }} />
        <div ref={layer3Ref} style={{ position: "absolute", inset: 0, backgroundColor: color3, clipPath: "circle(0px at 50% 0px)", WebkitClipPath: "circle(0px at 50% 0px)", willChange: "clip-path" }} />
      </div>
      {children}
    </div>, document.body,
  )
}

export { RippleRevealWave as CircleRevealLoader }
export const Component = RippleRevealWave
export default RippleRevealWave
