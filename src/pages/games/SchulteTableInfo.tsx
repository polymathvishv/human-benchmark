import { Link } from 'react-router-dom';
import styles from './GameInfo.module.css';

export default function SchulteTableInfo() {
  return (
    <div className={styles.infoSection}>
      {/* ── Section 1: History & Core Definition ── */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>What is the Schulte Table Test?</h2>
        <dl style={{ marginBottom: '1.5rem', backgroundColor: '#f8fafc', padding: '1.5rem', borderRadius: '12px' }}>
          <dt style={{ fontWeight: 700, color: '#111827', fontSize: '1.125rem' }}>Definition</dt>
          <dd style={{ color: '#4b5563', marginTop: '0.5rem', marginBottom: '1rem', lineHeight: '1.6' }}>
            A <strong>Schulte Table</strong> is a grid of randomly arranged numbers (typically a 5×5 grid containing numbers 1 to 25) designed to measure and train <strong>peripheral vision span</strong>, <strong>visual search velocity</strong>, and <strong>mental attention stability</strong>. The participant locates and selects the numbers in ascending numerical sequence as rapidly as possible while minimizing ocular saccades.
          </dd>
          <dt style={{ fontWeight: 700, color: '#111827', fontSize: '1.125rem' }}>Global Benchmarks (5×5 Grid)</dt>
          <dd style={{ color: '#4b5563', marginTop: '0.5rem', lineHeight: '1.6' }}>
            Healthy adults complete the standard 5×5 table in an average of <strong>16 to 22 seconds</strong> (approx. 750ms per tile). Elite performers, competitive speed readers, and fighter pilots consistently finish in <strong>under 12 seconds</strong> (Top 1%), relying almost entirely on wide-angle parafoveal scanning.
          </dd>
        </dl>

        <p className={styles.text}>
          The test was originally developed in 1962 by German psychiatrist and psychotherapist <strong>Walter Schulte</strong> at the University of Münster as a diagnostic instrument to assess attention stability, mental exhaustion, and psychopathology in brain-injury patients.
        </p>

        <p className={styles.text}>
          Over subsequent decades, the Schulte Table was adopted globally by aviation psychologists, cosmonaut flight surgeons, and speed-reading pioneers (such as Tony Buzan). It serves as the primary psychometric exercise for retraining the visual system from narrow line-by-line reading into expansive parallel field recognition.
        </p>
      </section>

      {/* ── Section 2: How to Do It Properly: Foveal vs. Peripheral Vision ── */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>How to Perform the Test Properly: The Peripheral Gaze Method</h2>
        <p className={styles.text}>
          Most untrained individuals approach a Schulte Table by "reading" it—darting their eyes horizontally from tile to tile in rapid jumps called <strong>saccades</strong>. However, each saccadic eye movement takes 200–250ms and temporarily blurs conscious perception (saccadic suppression).
        </p>

        <div className={styles.box}>
          <h3 className={styles.boxTitle}>The Three Zones of Human Vision</h3>
          <div>
            <div className={styles.chainRow}>
              <div className={styles.chainTime}>1° – 2°</div>
              <div className={styles.chainBox} style={{ backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', color: '#1e40af' }}>
                <strong>Foveal Center (Sharp Detail)</strong> — Highly packed with cone photoreceptors. Accounts for only ~1% of your retina but consumes 50% of the visual cortex. Slow to move between distant tiles.
              </div>
            </div>
            <div className={styles.chainRow}>
              <div className={styles.chainTime}>2° – 5°</div>
              <div className={styles.chainBox} style={{ backgroundColor: '#f0fdfa', border: '1px solid #99f6e4', color: '#0f766e' }}>
                <strong>Parafoveal Belt (Intermediate Field)</strong> — Sufficient resolution to distinguish number silhouettes, high-contrast digits, and spatial landmarks without moving your center of gaze.
              </div>
            </div>
            <div className={styles.chainRow}>
              <div className={styles.chainTime}>&gt; 5°</div>
              <div className={styles.chainBox} style={{ backgroundColor: '#faf5ff', border: '1px solid #e9d5ff', color: '#6b21a8' }}>
                <strong>Peripheral Periphery (Motion &amp; Field)</strong> — Dominated by rod photoreceptors with high temporal resolution. Detects contrast shifts and guides subconscious attentional spotting across the outer grid boundaries.
              </div>
            </div>
          </div>
          <p style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '1rem', lineHeight: '1.5' }}>
            <strong>The Master Technique:</strong> Fix your eyes firmly on the red <strong>Center Fixation Dot</strong>. Do not let your gaze wander to the corners. Expand your conscious awareness outward until you can perceive all four corners of the grid simultaneously. When you spot the target number in your peripheral field, tap it with your hand while keeping your ocular gaze centered.
          </p>
        </div>
      </section>

      {/* ── Section 3: Normative Benchmark Table ── */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Schulte Table 5×5 Normative Benchmark Table</h2>
        <p className={styles.text}>
          Standardized completion times and percentile tiers for healthy adults on a 5×5 (1–25) grid:
        </p>

        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Completion Time (5×5)</th>
                <th>Pace per Tile</th>
                <th>Percentile Rank</th>
                <th>Performance Tier</th>
                <th>Visual Search Profile</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>&lt; 12.0 seconds</strong></td>
                <td>&lt; 480 ms/tile</td>
                <td>Top 1% (99th %ile)</td>
                <td><span className={styles.highlightBadge} style={{ background: '#dcfce7', color: '#15803d' }}>Elite / Master</span></td>
                <td>Full parafoveal parallel intake; speed reader &amp; fighter pilot caliber</td>
              </tr>
              <tr>
                <td><strong>12.0 – 16.0 seconds</strong></td>
                <td>480 – 640 ms/tile</td>
                <td>Top 15% (85th %ile)</td>
                <td><span className={styles.highlightBadge} style={{ background: '#e0f2fe', color: '#0369a1' }}>Fast / Superior</span></td>
                <td>Minimal saccades; wide peripheral visual angle</td>
              </tr>
              <tr>
                <td><strong>16.0 – 22.0 seconds</strong></td>
                <td>640 – 880 ms/tile</td>
                <td>50th Percentile</td>
                <td><span className={styles.highlightBadge} style={{ background: '#fef3c7', color: '#92400e' }}>Average Norm</span></td>
                <td>Standard adult performance; occasional horizontal eye shifts</td>
              </tr>
              <tr>
                <td><strong>22.0 – 30.0 seconds</strong></td>
                <td>880 – 1200 ms/tile</td>
                <td>25th Percentile</td>
                <td><span className={styles.highlightBadge} style={{ background: '#fee2e2', color: '#991b1b' }}>Developing</span></td>
                <td>Sequential reading method; narrow foveal focus</td>
              </tr>
              <tr>
                <td><strong>&gt; 30.0 seconds</strong></td>
                <td>&gt; 1200 ms/tile</td>
                <td>Bottom 10%</td>
                <td><span className={styles.highlightBadge} style={{ background: '#f1f5f9', color: '#475569' }}>Beginner</span></td>
                <td>Attention fragmentation; high ocular fatigue</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* ── Section 4: Cognitive Enhancement Synergy (Caffeine + L-Theanine) ── */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Cognitive Enhancement &amp; Visual Search Speed</h2>
        <div style={{ backgroundColor: '#f0fdfa', border: '1.5px solid #99f6e4', borderRadius: '14px', padding: '1.25rem', marginBottom: '1.5rem' }}>
          <h4 style={{ margin: '0 0 0.5rem', color: '#0f766e', fontSize: '1.05rem', fontWeight: 800 }}>
            ⚡ Clinical Research: Caffeine &amp; L-Theanine Synergistic Nootropic Effect
          </h4>
          <p style={{ margin: '0 0 0.85rem', color: '#134e4a', fontSize: '0.9rem', lineHeight: '1.65' }}>
            Clinical psychopharmacology trials investigating rapid visual search and executive attention tasks reveal a remarkable performance enhancement when combining caffeine with the tea amino acid <strong>L-Theanine</strong>:
          </p>
          <div className={styles.grid2}>
            <div style={{ backgroundColor: '#ffffff', border: '1px solid #ccfbf1', borderRadius: '10px', padding: '1rem' }}>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#0d9488', marginBottom: '0.2rem' }}>+13.33%</div>
              <strong style={{ fontSize: '0.85rem', color: '#0f766e', display: 'block', marginBottom: '0.35rem' }}>Schulte Table Search Speed</strong>
              <p style={{ margin: 0, fontSize: '0.8rem', color: '#475569', lineHeight: '1.5' }}>
                Pairing <strong>40mg natural caffeine</strong> with <strong>60mg L-Theanine</strong> significantly speeds up visual target acquisition time on Schulte tables compared to placebo.
              </p>
            </div>
            <div style={{ backgroundColor: '#ffffff', border: '1px solid #ccfbf1', borderRadius: '10px', padding: '1rem' }}>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#0284c7', marginBottom: '0.2rem' }}>+16.09%</div>
              <strong style={{ fontSize: '0.85rem', color: '#0369a1', display: 'block', marginBottom: '0.35rem' }}>Stroop High-Attention Speed</strong>
              <p style={{ margin: 0, fontSize: '0.8rem', color: '#475569', lineHeight: '1.5' }}>
                The same natural ratio boosts high-attention state reaction time in the <Link to="/stroop-test" style={{ color: '#0284c7', textDecoration: 'underline' }}>Stroop Test</Link> by 16.09% while suppressing jitter and heart-rate elevation.
              </p>
            </div>
          </div>
          <p style={{ margin: '0.85rem 0 0', color: '#0f766e', fontSize: '0.8rem', lineHeight: '1.5' }}>
            <strong>Why it works:</strong> Caffeine blocks adenosine A1 and A2A receptors in the basal forebrain to eliminate mental lethargy, while L-Theanine crosses the blood-brain barrier to stimulate inhibitory GABA receptors and generate 8–12 Hz alpha brainwaves. The result is "relaxed alertness"—eliminating ocular jitter while maintaining hyper-focused visual scanning.
          </p>
        </div>
      </section>

      {/* ── Section 5: Real-World Applications ── */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Real-World Significance &amp; Practical Training</h2>
        <p className={styles.text}>
          Practicing Schulte Tables 5 to 10 minutes daily produces measurable cross-transfer to high-speed visual tasks:
        </p>

        <div className={styles.grid3}>
          <div className={styles.card} style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', padding: '1rem', borderRadius: '12px' }}>
            <strong style={{ display: 'block', color: '#0f172a', marginBottom: '0.4rem' }}>Speed Reading &amp; Skimming</strong>
            <p style={{ margin: 0, fontSize: '0.85rem', color: '#64748b', lineHeight: '1.5' }}>
              Doubles your horizontal visual span, allowing you to absorb an entire line or paragraph of text in a single glance rather than reading word-by-word.
            </p>
          </div>
          <div className={styles.card} style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', padding: '1rem', borderRadius: '12px' }}>
            <strong style={{ display: 'block', color: '#0f172a', marginBottom: '0.4rem' }}>Aviation &amp; Radar Monitoring</strong>
            <p style={{ margin: 0, fontSize: '0.85rem', color: '#64748b', lineHeight: '1.5' }}>
              Pilots scan cockpit instruments and instrument panels simultaneously while maintaining a steady forward horizon gaze.
            </p>
          </div>
          <div className={styles.card} style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', padding: '1rem', borderRadius: '12px' }}>
            <strong style={{ display: 'block', color: '#0f172a', marginBottom: '0.4rem' }}>Esports &amp; Peripheral Mini-Maps</strong>
            <p style={{ margin: 0, fontSize: '0.85rem', color: '#64748b', lineHeight: '1.5' }}>
              FPS and MOBA players detect peripheral enemy silhouettes and mini-map notifications without taking their crosshair off the center angle.
            </p>
          </div>
        </div>

        <div style={{ marginTop: '1.5rem', padding: '1.25rem', backgroundColor: '#f0fdfa', borderRadius: '12px', border: '1px solid #99f6e4' }}>
          <h4 style={{ margin: '0 0 0.5rem', color: '#0f766e', fontSize: '1rem' }}>Related Cognitive Benchmarks</h4>
          <p style={{ margin: '0 0 0.75rem', fontSize: '0.875rem', color: '#134e4a', lineHeight: '1.6' }}>
            Test your other sensory and attention systems on Human Benchmark:
          </p>
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <Link to="/stroop-test" style={{ color: '#0d9488', fontWeight: 700, fontSize: '0.875rem', textDecoration: 'underline' }}>
              Stroop Effect Test (Executive Attention &amp; ACC) →
            </Link>
            <Link to="/aim-trainer" style={{ color: '#0d9488', fontWeight: 700, fontSize: '0.875rem', textDecoration: 'underline' }}>
              Aim Trainer (Visuomotor Target Acquisition) →
            </Link>
            <Link to="/visual-memory" style={{ color: '#0d9488', fontWeight: 700, fontSize: '0.875rem', textDecoration: 'underline' }}>
              Visual Memory Test (Spatial Pattern Recall) →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

