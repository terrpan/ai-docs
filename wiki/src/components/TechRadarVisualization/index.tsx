import React, { useEffect, useRef, useState } from 'react';
import Link from '@docusaurus/Link';
import * as d3 from 'd3';
import { techRadarData, quadrants, rings, type RadarEntry } from '../../data/tech-radar-data';
import styles from './styles.module.css';

export default function TechRadarVisualization(): JSX.Element {
  const svgRef = useRef<SVGSVGElement>(null);
  const [selectedEntry, setSelectedEntry] = useState<RadarEntry | null>(null);

  useEffect(() => {
    if (!svgRef.current) return;

    // Configuration
    const width = 800;
    const height = 800;
    const radius = Math.min(width, height) / 2 - 40;
    const center = { x: width / 2, y: height / 2 };

    // Clear previous content
    d3.select(svgRef.current).selectAll('*').remove();

    const svg = d3.select(svgRef.current)
      .attr('width', width)
      .attr('height', height)
      .attr('viewBox', `0 0 ${width} ${height}`);

    const g = svg.append('g')
      .attr('transform', `translate(${center.x},${center.y})`);

    // Ring scales
    const ringScale = d3.scaleLinear()
      .domain([0, rings.length])
      .range([0, radius]);

    // Draw rings
    rings.forEach((ring, i) => {
      const innerRadius = ringScale(i);
      const outerRadius = ringScale(i + 1);

      g.append('circle')
        .attr('r', outerRadius)
        .attr('fill', 'none')
        .attr('stroke', '#e0e0e0')
        .attr('stroke-width', 2);

      // Add ring labels
      if (i < rings.length) {
        g.append('text')
          .attr('x', 0)
          .attr('y', -(innerRadius + outerRadius) / 2)
          .attr('text-anchor', 'middle')
          .attr('font-size', '14px')
          .attr('font-weight', 'bold')
          .attr('fill', ring.color)
          .text(ring.name);
      }
    });

    // Draw quadrant lines
    [0, 90, 180, 270].forEach(angle => {
      const rad = (angle * Math.PI) / 180;
      g.append('line')
        .attr('x1', 0)
        .attr('y1', 0)
        .attr('x2', radius * Math.cos(rad))
        .attr('y2', radius * Math.sin(rad))
        .attr('stroke', '#e0e0e0')
        .attr('stroke-width', 2);
    });

    // Add quadrant labels
    const quadrantPositions = [
      { x: radius * 0.7, y: -radius * 0.7, anchor: 'middle' }, // Top right
      { x: radius * 0.7, y: radius * 0.7, anchor: 'middle' },  // Bottom right
      { x: -radius * 0.7, y: radius * 0.7, anchor: 'middle' }, // Bottom left
      { x: -radius * 0.7, y: -radius * 0.7, anchor: 'middle' } // Top left
    ];

    quadrants.forEach((quadrant, i) => {
      const pos = quadrantPositions[i];
      g.append('text')
        .attr('x', pos.x)
        .attr('y', pos.y)
        .attr('text-anchor', pos.anchor)
        .attr('font-size', '16px')
        .attr('font-weight', 'bold')
        .attr('fill', '#333')
        .text(quadrant.name);
    });

    // Plot entries
    techRadarData.forEach((entry, idx) => {
      const ring = entry.ring;
      const quadrant = entry.quadrant;

      // Calculate position
      const ringInnerRadius = ringScale(ring) + 20;
      const ringOuterRadius = ringScale(ring + 1) - 20;
      const ringRadius = ringInnerRadius + (ringOuterRadius - ringInnerRadius) * Math.random();

      // Angle within quadrant
      const quadrantStartAngle = quadrant * 90;
      const angle = quadrantStartAngle + 10 + Math.random() * 70; // Random within quadrant
      const rad = (angle * Math.PI) / 180;

      const x = ringRadius * Math.cos(rad);
      const y = ringRadius * Math.sin(rad);

      // Create blip group
      const blip = g.append('g')
        .attr('class', 'blip')
        .attr('transform', `translate(${x},${y})`)
        .style('cursor', 'pointer');

      // Blip circle
      blip.append('circle')
        .attr('r', 8)
        .attr('fill', rings[ring].color)
        .attr('stroke', '#fff')
        .attr('stroke-width', 2);

      // Movement indicator
      if (entry.moved !== 0) {
        blip.append('text')
          .attr('x', 0)
          .attr('y', 4)
          .attr('text-anchor', 'middle')
          .attr('font-size', '10px')
          .attr('fill', '#fff')
          .attr('font-weight', 'bold')
          .text(entry.moved > 0 ? '▲' : '▼');
      }

      // Number label
      blip.append('text')
        .attr('x', 12)
        .attr('y', 4)
        .attr('font-size', '11px')
        .attr('font-weight', 'bold')
        .attr('fill', '#333')
        .text(idx + 1);

      // Add tooltip text (hidden by default)
      const tooltip = blip.append('text')
        .attr('class', 'blip-tooltip')
        .attr('x', 0)
        .attr('y', -15)
        .attr('text-anchor', 'middle')
        .attr('font-size', '12px')
        .attr('font-weight', 'bold')
        .attr('fill', '#333')
        .attr('opacity', 0)
        .attr('pointer-events', 'none')
        .style('background', 'white')
        .text(entry.label);

      // Add white background for tooltip
      const bbox = (tooltip.node() as SVGTextElement).getBBox();
      blip.insert('rect', '.blip-tooltip')
        .attr('class', 'blip-tooltip-bg')
        .attr('x', bbox.x - 4)
        .attr('y', bbox.y - 2)
        .attr('width', bbox.width + 8)
        .attr('height', bbox.height + 4)
        .attr('fill', 'white')
        .attr('stroke', '#333')
        .attr('stroke-width', 1)
        .attr('rx', 3)
        .attr('opacity', 0)
        .attr('pointer-events', 'none');

      // Hover effects
      blip.on('mouseenter', function(this: SVGGElement) {
        d3.select(this).select('circle')
          .transition()
          .duration(200)
          .attr('r', 12);

        d3.select(this).selectAll('.blip-tooltip, .blip-tooltip-bg')
          .transition()
          .duration(200)
          .attr('opacity', 1);

        setSelectedEntry(entry);
      });

      blip.on('mouseleave', function(this: SVGGElement) {
        d3.select(this).select('circle')
          .transition()
          .duration(200)
          .attr('r', 8);

        d3.select(this).selectAll('.blip-tooltip, .blip-tooltip-bg')
          .transition()
          .duration(200)
          .attr('opacity', 0);
      });

      // Click to navigate
      if (entry.link) {
        blip.on('click', () => {
          if (entry.link) {
            window.location.href = entry.link;
          }
        });
      }
    });

  }, []);

  return (
    <div className={styles.visualizationContainer}>
      <svg ref={svgRef} className={styles.radarSvg}></svg>

      {selectedEntry && (
        <div className={styles.tooltip}>
          <h4>{selectedEntry.label}</h4>
          <p>
            <strong>Status:</strong> {rings[selectedEntry.ring].name}
            {selectedEntry.moved > 0 && <span className={styles.movementUp}> ▲ Moving in</span>}
            {selectedEntry.moved < 0 && <span className={styles.movementDown}> ▼ Moving out</span>}
          </p>
          {selectedEntry.link && (
            <Link to={selectedEntry.link} className={styles.tooltipLink}>
              View documentation →
            </Link>
          )}
        </div>
      )}

      <div className={styles.legend}>
        <h3>Technology List</h3>
        <div className={styles.quadrantLists}>
          {quadrants.map((quadrant, qIdx) => (
            <div key={qIdx} className={styles.quadrantList}>
              <h4>{quadrant.name}</h4>
              {rings.map((ring, rIdx) => {
                const entries = techRadarData.filter(
                  e => e.quadrant === qIdx && e.ring === rIdx
                );
                if (entries.length === 0) return null;

                return (
                  <div key={rIdx} className={styles.ringSection}>
                    <h5 style={{color: ring.color}}>{ring.name}</h5>
                    <ul>
                      {entries.map((entry, eIdx) => {
                        const idx = techRadarData.indexOf(entry);
                        return (
                          <li key={eIdx}>
                            <span className={styles.blipNumber}>{idx + 1}</span>
                            {entry.link ? (
                              <Link to={entry.link}>{entry.label}</Link>
                            ) : (
                              <span>{entry.label}</span>
                            )}
                            {entry.moved > 0 && <span className={styles.movementUp}> ▲</span>}
                            {entry.moved < 0 && <span className={styles.movementDown}> ▼</span>}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
