import { siteMeta } from '../data/catalogue'

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <p>
        Packman prototype — Results through N = 5023. Distances as of 2026-12-31. Packo reference distances as of 2026-11-30.
      </p>
      <p>
        <a href={siteMeta.links.privacy} target="_blank" rel="noreferrer">
          Privacy statement
        </a>
      </p>
    </footer>
  )
}
