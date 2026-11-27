import { AppShell } from '@x10/shared/runtime';
import { Callout, PageHeader, Section } from '@x10/shared/ui';

import { GUST_CONFIG } from '../domain/config';

export function AboutPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6">
        <PageHeader title="About Gust Limit" />

        <Section title="The problem">
          <p className="text-sm text-muted leading-relaxed">
            A winter market, ice rink, and lights trail rely on temporary structures—stalls, marquees, inflatables,
            LED screens, and observation wheels—each with a manufacturer&apos;s gust limit and stand-down lead time.
            Forecast gusts are quoted at 10 m, while structures stand from 3 m to 20 m and catch wind differently
            depending on open-face orientation and ballast. Gust Limit calculates height-adjusted gusts, overturning
            factors of safety, and exact call-by times.
          </p>
        </Section>

        <Section title="Model rules and thresholds">
          <ul className="list-disc space-y-2 pl-5 text-sm text-muted">
            <li>
              <strong>Height adjustment:</strong> G_h = G_10 × (max(h, {GUST_CONFIG.MIN_HEIGHT_M}) / {GUST_CONFIG.REF_HEIGHT_M})^α,
              with α = {GUST_CONFIG.ALPHA_OPEN} (open terrain) or {GUST_CONFIG.ALPHA_URBAN} (urban).
            </li>
            <li>
              <strong>Utilisation &amp; mean-wind limits:</strong> u = G_h / gustLimit (&lt; 85% open, 85–100% restrict,
              ≥ 100% close). Mean-wind limits (inflatables default {GUST_CONFIG.INFLATABLE_MEAN_LIMIT_KMH} km/h) close
              the structure regardless of gust utilisation.
            </li>
            <li>
              <strong>Overturning safety:</strong> Dynamic pressure q = 0.5 × {GUST_CONFIG.AIR_DENSITY} × (V/3.6)² Pa;
              FS = M_r / M_o. FS &lt; {GUST_CONFIG.FS_RESTRICT} restricts; FS &lt; {GUST_CONFIG.FS_CLOSE} closes.
            </li>
            <li>
              <strong>Governance:</strong> Overriding a worse model call requires a {GUST_CONFIG.OVERRIDE_REASON_MIN}-character
              reason and Event director approval. Inflatable close limits and mean-wind closes cannot be overridden.
            </li>
          </ul>
        </Section>

        <Callout tone="info" title="Operational safety notice">
          Gust Limit supports temporary-structure wind management and stand-down planning; it is not structural
          engineering or statutory safety advice. Always follow manufacturer manuals and site-calibrated anemometers.
        </Callout>
      </div>
    </AppShell>
  );
}
