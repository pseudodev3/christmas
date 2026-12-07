import './Footer.css';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-brand-block">
          <a href="#top" className="footer-brand">
            Maison Hiver
          </a>
          <p className="footer-note">
            Warm wishes for Christmas and the quiet days of winter.
          </p>
        </div>

        <nav className="footer-nav" aria-label="Footer">
          <a href="#advent" className="footer-link">
            Advent
          </a>
          <a href="#evening" className="footer-link">
            Evening
          </a>
          <a href="#atmosphere" className="footer-link">
            Atmosphere
          </a>
          <a href="#keepsake" className="footer-link">
            Keepsake
          </a>
        </nav>
      </div>
    </footer>
  );
}
