import { Briefcase, Code2, ExternalLink, Mail } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui'

const strengths = [
  {
    label: 'Product focus',
    text: 'Designed around everyday store workflows, from stock tracking to sales visibility.',
  },
  {
    label: 'Clear workspace',
    text: 'Readable tables, consistent controls and task-first layouts built for daily use.',
  },
  {
    label: 'Account-scoped data',
    text: 'Separate authenticated workspaces keep each store’s products and sales organized.',
  },
]

const techStack = [
  ['React', 'Component-driven UI, hooks and client-side routing.'],
  ['Tailwind CSS', 'Semantic light and dark mode design tokens with consistent spacing.'],
  ['Vite', 'Fast local development and optimized production builds.'],
  ['Spring Boot', 'REST API layer for inventory, sales and authentication workflows.'],
  ['Java', 'Typed backend logic with transactional sale recording.'],
  ['TiDB Cloud', 'Persistent MySQL-compatible storage for products, sales and accounts.'],
]

const socialLinks = [
  {
    label: 'Email',
    href: 'mailto:asmehta667@gmail.com',
    icon: Mail,
  },
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/in/anuj-mehta-6283bb28b/',
    icon: Briefcase,
  },
  {
    label: 'GitHub',
    href: 'https://github.com/mokeyType',
    icon: Code2,
  },
]

/**
 * Clean, design-system-aligned About page.
 */
function AboutUs() {
  return (
    <div className="flex max-w-5xl flex-col gap-5">
      <div className="flex flex-col gap-0.5">
        <h1 className="ei-page-heading">About</h1>
        <p className="text-[14px] text-muted-foreground">
          Background and technology behind ExpressInventory.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Practical inventory and sales software</CardTitle>
            <CardDescription>
              Built to help shopkeepers and small business owners keep products, stock levels and
              recorded sales organized in one workspace.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-3">
              {strengths.map((item) => (
                <li key={item.label} className="flex flex-col gap-1">
                  <span className="text-[13px] font-semibold text-foreground">{item.label}</span>
                  <span className="text-[13px] leading-relaxed text-muted-foreground">
                    {item.text}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Created by</CardTitle>
            <CardDescription>Anuj Mehta — Full-stack developer</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {socialLinks.map((link) => {
              const Icon = link.icon
              return (
                <a
                  key={link.label}
                  href={link.href}
                  target={link.href.startsWith('mailto:') ? undefined : '_blank'}
                  rel={link.href.startsWith('mailto:') ? undefined : 'noreferrer'}
                  className="flex h-9 items-center justify-between gap-2 rounded-sm border border-border bg-surface px-3 text-[13px] font-medium text-foreground ei-transition hover:bg-surface-subtle hover:border-border-strong ei-focus-ring"
                >
                  <span className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                    <span>{link.label}</span>
                  </span>
                  <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                </a>
              )
            })}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Technology stack</CardTitle>
          <CardDescription>
            Core technologies powering the frontend interface and backend API.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-2 lg:grid-cols-3">
            {techStack.map(([name, description]) => (
              <div key={name} className="flex flex-col gap-0.5">
                <dt className="text-[13px] font-semibold text-foreground">{name}</dt>
                <dd className="text-[13px] leading-relaxed text-muted-foreground">{description}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
    </div>
  )
}

export default AboutUs
