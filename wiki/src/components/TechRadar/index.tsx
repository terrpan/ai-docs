import React from 'react';
import Link from '@docusaurus/Link';
import { techRadarData, quadrants, rings } from '../../data/tech-radar-data';
import styles from './styles.module.css';

export default function TechRadar(): JSX.Element {
  // Group entries by quadrant and ring
  const groupedData = quadrants.map((quadrant, qIdx) => ({
    ...quadrant,
    rings: rings.map((ring, rIdx) => ({
      ...ring,
      entries: techRadarData.filter(e => e.quadrant === qIdx && e.ring === rIdx)
    }))
  }));

  return (
    <div className={styles.radarContainer}>
      <div className={styles.radarGrid}>
        {groupedData.map((quadrant, qIdx) => (
          <div key={qIdx} className={styles.quadrant}>
            <h2 className={styles.quadrantTitle}>{quadrant.name}</h2>
            {quadrant.rings.map((ring, rIdx) => (
              <div key={rIdx} className={styles.ring}>
                <h3 className={styles.ringTitle} style={{color: ring.color}}>
                  {ring.name}
                </h3>
                <ul className={styles.entryList}>
                  {ring.entries.map((entry, eIdx) => (
                    <li key={eIdx} className={styles.entry}>
                      {entry.link ? (
                        <Link to={entry.link} className={styles.entryLink}>
                          {entry.label}
                          {entry.moved > 0 && <span className={styles.movementUp}> ▲</span>}
                          {entry.moved < 0 && <span className={styles.movementDown}> ▼</span>}
                        </Link>
                      ) : (
                        <span>
                          {entry.label}
                          {entry.moved > 0 && <span className={styles.movementUp}> ▲</span>}
                          {entry.moved < 0 && <span className={styles.movementDown}> ▼</span>}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className={styles.legend}>
        <h3>How to Read the Tech Radar</h3>
        <div className={styles.legendContent}>
          <div className={styles.ringLegend}>
            <h4>Rings (Adoption Level)</h4>
            <div className={styles.ringItem}>
              <span className={styles.ringDot} style={{backgroundColor: '#5ba300'}}></span>
              <div>
                <strong>ADOPT</strong>: Technologies we have high confidence in. Use these for production.
              </div>
            </div>
            <div className={styles.ringItem}>
              <span className={styles.ringDot} style={{backgroundColor: '#009eb0'}}></span>
              <div>
                <strong>TRIAL</strong>: Worth pursuing in projects that can handle some risk.
              </div>
            </div>
            <div className={styles.ringItem}>
              <span className={styles.ringDot} style={{backgroundColor: '#c7ba00'}}></span>
              <div>
                <strong>ASSESS</strong>: Explore these to understand their potential impact.
              </div>
            </div>
            <div className={styles.ringItem}>
              <span className={styles.ringDot} style={{backgroundColor: '#e09b96'}}></span>
              <div>
                <strong>HOLD</strong>: Avoid for new projects. Migrate away when feasible.
              </div>
            </div>
          </div>

          <div className={styles.movementLegend}>
            <h4>Movement</h4>
            <p><span className={styles.movementUp}>▲</span> Moving toward ADOPT (increased confidence)</p>
            <p><span className={styles.movementDown}>▼</span> Moving toward HOLD (decreased confidence)</p>
            <p>● No change in position</p>
          </div>
        </div>
      </div>
    </div>
  );
}
