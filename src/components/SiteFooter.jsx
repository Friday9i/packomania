import { siteMeta } from '../data/catalogue'

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <p>
        Packman prototype — last catalogue update {siteMeta.lastHomeUpdate}.
      </p>
      <p>
        <a href={siteMeta.links.privacy} target="_blank" rel="noreferrer">
          Privacy statement
        </a>
      </p>
    </footer>
  )
}
