import { EVENING_NOTES } from '../data/wishes';
import './WinterEvening.css';

export function WinterEvening() {
  return (
    <section id="evening" className="evening-section" aria-labelledby="evening-heading">
      <div className="container evening-grid">
        <figure className="evening-media">
          <div className="evening-image-frame">
            <img
              src="/images/winter-table.jpg"
              alt="A candlelit Christmas Eve dining table laid with linen, pine boughs, and dried clementines beside a snow-dusted forest window"
              className="evening-image"
              width={1152}
              height={896}
              loading="lazy"
            />
          </div>
        </figure>

        <div className="evening-copy">
          <h2 id="evening-heading" className="section-title">
            The Christmas Eve table
          </h2>
          <p className="section-subtitle">
            Three quiet hours to linger with the people you love.
          </p>

          <ol className="evening-list">
            {EVENING_NOTES.map((item) => (
              <li key={item.time} className="evening-item">
                <span className="evening-time tabular">{item.time}</span>
                <div className="evening-item-body">
                  <h3 className="evening-item-title">{item.heading}</h3>
                  <p className="evening-item-detail">{item.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
