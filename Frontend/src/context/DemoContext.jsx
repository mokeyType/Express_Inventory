import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { driver } from 'driver.js'
import 'driver.js/dist/driver.css'
import { Eye, X } from 'lucide-react'
import { useAuth } from './useAuth'
import DemoContext from './DemoContextInstance'
import { TOUR_STEPS } from '@/components/demo/tourSteps'
import { WelcomeDemoModal } from '@/components/demo/WelcomeDemoModal'
import { DemoPreviewCard } from '@/components/demo/DemoPreviewCard'
import '@/components/demo/demoStyles.css'

const ELEMENT_WAIT_TIMEOUT_MS = 4500

function isElementVisible(el) {
  if (!el) return false
  const rect = el.getBoundingClientRect()
  const style = window.getComputedStyle(el)
  return (
    rect.width > 0 &&
    rect.height > 0 &&
    style.display !== 'none' &&
    style.visibility !== 'hidden'
  )
}

function findVisibleTarget(step) {
  if (step.selector) {
    const primary = document.querySelector(step.selector)
    if (isElementVisible(primary)) return primary
  }
  if (step.fallbackSelector) {
    const fallback = document.querySelector(step.fallbackSelector)
    if (isElementVisible(fallback)) return fallback
  }
  return null
}

/**
 * Waits for a tour target to mount and become visible using MutationObserver
 * with a safety timeout so navigation never stalls indefinitely.
 */
function waitForTargetElement(step, signal) {
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve(null)
      return
    }

    const immediate = findVisibleTarget(step)
    if (immediate) {
      resolve(immediate)
      return
    }

    let settled = false
    const finish = (el) => {
      if (settled) return
      settled = true
      observer.disconnect()
      window.clearTimeout(timeoutId)
      signal.removeEventListener('abort', onAbort)
      resolve(el)
    }

    const onAbort = () => finish(null)
    const observer = new MutationObserver(() => {
      const candidate = findVisibleTarget(step)
      if (candidate) {
        window.requestAnimationFrame(() => finish(candidate))
      }
    })

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'data-tour', 'hidden'],
    })

    signal.addEventListener('abort', onAbort, { once: true })
    const timeoutId = window.setTimeout(() => {
      finish(findVisibleTarget(step))
    }, ELEMENT_WAIT_TIMEOUT_MS)
  })
}

export function DemoProvider({ children }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, freshLogin, consumeFreshLogin } = useAuth()

  const [isTourActive, setIsTourActive] = useState(false)
  const [activeStepIndex, setActiveStepIndex] = useState(-1)
  const [activePreview, setActivePreview] = useState(null)

  const driverRef = useRef(null)
  const abortControllerRef = useRef(null)
  const isNavigatingStepRef = useRef(false)
  const tourActiveRef = useRef(false)
  const goToStepRef = useRef(null)
  const pathnameRef = useRef(location.pathname)
  const hashRef = useRef(location.hash)

  // Derived cleanly from in-memory freshLogin flag & user's DB preference (no cascading effect setState).
  const welcomeOpen = Boolean(user && freshLogin && user.showDemoOnLogin !== false && !isTourActive)

  useEffect(() => {
    pathnameRef.current = location.pathname
    hashRef.current = location.hash
  }, [location.pathname, location.hash])

  const cleanupTour = useCallback(() => {
    tourActiveRef.current = false
    isNavigatingStepRef.current = false

    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
    }
    if (driverRef.current) {
      try {
        driverRef.current.destroy()
      } catch {
        // Already destroyed
      }
      driverRef.current = null
    }

    document.body.classList.remove('ei-demo-active')
    setIsTourActive(false)
    setActiveStepIndex(-1)
    setActivePreview(null)
  }, [])

  // Clear freshLogin automatically if user's preference is OFF so it never lingers.
  useEffect(() => {
    if (freshLogin && user && user.showDemoOnLogin === false) {
      consumeFreshLogin()
    }
  }, [consumeFreshLogin, freshLogin, user])

  // Clean up tour if user logs out or provider unmounts.
  useEffect(() => {
    if (!user && tourActiveRef.current) {
      cleanupTour()
    }
  }, [cleanupTour, user])

  useEffect(() => () => cleanupTour(), [cleanupTour])

  const goToStep = useCallback(
    async (index) => {
      if (!tourActiveRef.current) return
      if (index < 0 || index >= TOUR_STEPS.length) {
        cleanupTour()
        return
      }

      // Cancel any previous pending observer
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
      const controller = new AbortController()
      abortControllerRef.current = controller
      isNavigatingStepRef.current = true

      const step = TOUR_STEPS[index]
      setActiveStepIndex(index)
      setActivePreview(step.preview || null)

      // Navigate if needed
      const targetUrl = `${step.route}${step.hash || ''}`
      const needsRouteChange =
        pathnameRef.current !== step.route ||
        (Boolean(step.hash) && hashRef.current !== step.hash)

      if (needsRouteChange) {
        navigate(targetUrl)
      }

      const targetEl = await waitForTargetElement(step, controller.signal)
      if (controller.signal.aborted || !tourActiveRef.current) return

      if (targetEl) {
        try {
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' })
        } catch {
          targetEl.scrollIntoView()
        }
      }

      // Brief frame flush after scroll so popover positions accurately
      await new Promise((r) => window.requestAnimationFrame(() => window.requestAnimationFrame(r)))
      if (controller.signal.aborted || !tourActiveRef.current) return

      // Destroy previous instance cleanly before highlighting next step across routes
      if (driverRef.current) {
        try {
          driverRef.current.destroy()
        } catch {
          // Ignore
        }
        driverRef.current = null
      }

      const isLast = index === TOUR_STEPS.length - 1
      const isFirst = index === 0
      const titleHtml = `<span class="ei-tour-phase">${step.phase}</span><div>${step.title}</div>`

      const instance = driver({
        animate: !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
        showProgress: true,
        progressText: `Step ${index + 1} of ${TOUR_STEPS.length}`,
        showButtons: isFirst ? ['next', 'close'] : ['previous', 'next', 'close'],
        nextBtnText: isLast ? 'Finish Demo' : 'Next',
        doneBtnText: isLast ? 'Finish Demo' : 'Next',
        prevBtnText: 'Previous',
        allowClose: true,
        overlayClickBehavior: () => {},
        disableActiveInteraction: true,
        allowedElements: ['.driver-allowed-element'],
        popoverClass: 'ei-driver-popover',
        stagePadding: 8,
        stageRadius: 8,
        onNextClick: () => {
          if (isLast) {
            cleanupTour()
          } else {
            goToStepRef.current?.(index + 1)
          }
        },
        onPrevClick: () => {
          if (!isFirst) {
            goToStepRef.current?.(index - 1)
          }
        },
        onCloseClick: () => {
          cleanupTour()
        },
        onDestroyed: () => {
          if (!isNavigatingStepRef.current && tourActiveRef.current && driverRef.current === instance) {
            cleanupTour()
          }
        },
      })

      driverRef.current = instance
      isNavigatingStepRef.current = false

      const stepConfig = {
        popover: {
          title: titleHtml,
          description: step.description,
          side: step.side || 'bottom',
          align: step.align || 'center',
          showProgress: true,
          progressText: `Step ${index + 1} of ${TOUR_STEPS.length}`,
          showButtons: isFirst ? ['next', 'close'] : ['previous', 'next', 'close'],
          nextBtnText: isLast ? 'Finish Demo' : 'Next',
          doneBtnText: isLast ? 'Finish Demo' : 'Next',
          prevBtnText: 'Previous',
          onNextClick: () => {
            if (isLast) {
              cleanupTour()
            } else {
              goToStepRef.current?.(index + 1)
            }
          },
          onPrevClick: () => {
            if (!isFirst) {
              goToStepRef.current?.(index - 1)
            }
          },
          onCloseClick: () => {
            cleanupTour()
          },
        },
      }
      if (targetEl) {
        stepConfig.element = targetEl
      }

      instance.highlight(stepConfig)
    },
    [cleanupTour, navigate],
  )

  useEffect(() => {
    goToStepRef.current = goToStep
  }, [goToStep])

  const handleWelcomeOpenChange = useCallback(
    (nextOpen) => {
      if (!nextOpen) {
        consumeFreshLogin()
      }
    },
    [consumeFreshLogin],
  )

  const startTour = useCallback(() => {
    consumeFreshLogin()
    cleanupTour()
    tourActiveRef.current = true
    document.body.classList.add('ei-demo-active')
    setIsTourActive(true)
    goToStep(0)
  }, [cleanupTour, consumeFreshLogin, goToStep])

  const value = useMemo(
    () => ({
      isTourActive,
      activeStepIndex,
      totalSteps: TOUR_STEPS.length,
      welcomeOpen,
      startTour,
      exitTour: cleanupTour,
    }),
    [activeStepIndex, cleanupTour, isTourActive, startTour, welcomeOpen],
  )

  return (
    <DemoContext.Provider value={value}>
      {children}

      <WelcomeDemoModal
        open={welcomeOpen}
        onOpenChange={handleWelcomeOpenChange}
        onStartDemo={startTour}
      />

      {/* Compact read-only indicator while tour is active (always clickable above Driver.js overlay) */}
      {isTourActive && (
        <div
          role="status"
          aria-live="polite"
          className="driver-allowed-element ei-demo-badge fixed bottom-4 left-4 flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-[12px] font-medium text-foreground shadow-dialog"
        >
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary-subtle text-primary">
            <Eye className="h-3 w-3" aria-hidden="true" />
          </span>
          <span>Demo mode · Read-only</span>
          <button
            type="button"
            onClick={cleanupTour}
            aria-label="Exit guided demo"
            className="ml-1 inline-flex items-center gap-1 rounded-sm border border-border px-2 py-0.5 text-[11px] font-medium text-muted-foreground ei-transition hover:bg-surface-subtle hover:text-foreground ei-focus-ring"
          >
            <X className="h-3 w-3" aria-hidden="true" />
            <span>Exit</span>
          </button>
        </div>
      )}

      {/* Isolated frontend-only sample data previews for sales, reservation & payment steps */}
      {isTourActive && activePreview && (
        <DemoPreviewCard mode={activePreview} />
      )}
    </DemoContext.Provider>
  )
}
