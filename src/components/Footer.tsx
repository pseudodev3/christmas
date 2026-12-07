import { memo } from 'react';
import './Footer.css';

export const Footer = memo(function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-brand-block">
          <a href="#top" className="footer-brand">
            Maison Noël
          </a>
          <p className="footer-note">
            Merry Christmas and warm winter wishes to you and yours.
          </p>
        </div>

        <nav className="footer-nav" aria-label="Footer">
          <a href="#wish-tree" className="footer-link">
            Wish tree
          </a>
          <a href="#advent" className="footer-link">
            Advent
          </a>
          <a href="#atmosphere" className="footer-link">
            Music & snow
          </a>
          <a href="#keepsake" className="footer-link">
            Keepsake
          </a>
        </nav>
      </div>
    </footer>
  );
});
