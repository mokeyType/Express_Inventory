import { Navigate } from 'react-router-dom'
import { useAuth } from '@/context/useAuth'
import {
  BusinessSection,
  CallToAction,
  FaqSection,
  FeaturesSection,
  HeroSection,
  PublicFooter,
  PublicNavbar,
} from '@/components/landing'
import { MotionBackground } from '@/components/landing/motion'
import '@/components/landing/motion/landing-motion.css'

/**
 * Public SaaS landing page for ExpressInventory.
 * Renders immediately without blocking on Render cold-start /auth/me checks;
 * if an authenticated session is confirmed in the background, redirects to /dashboard.
 */
function Landing() {
  const { isAuthenticated, loading } = useAuth()

  if (!loading && isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <div className="ei-landing-theme min-h-screen w-full overflow-x-clip bg-canvas text-foreground">
      <a
        href="#landing-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-sm focus:bg-primary focus:px-3 focus:py-2 focus:text-[13px] focus:font-medium focus:text-primary-foreground"
      >
        Skip to content
      </a>

      <PublicNavbar />

      <div className="relative">
        <MotionBackground variant="page" />
        <main id="landing-main" className="relative z-10">
          <HeroSection />
          <FeaturesSection />
          <BusinessSection />
          <FaqSection />
          <CallToAction />
        </main>
      </div>

      <PublicFooter />
    </div>
  )
}

export default Landing
