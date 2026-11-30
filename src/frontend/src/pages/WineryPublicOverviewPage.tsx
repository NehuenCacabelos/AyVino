import { useOutletContext } from 'react-router-dom';
import type { WineryPublicOutletContext } from './WineryPublicProfileLayout';
import { WineryProfileOverviewContent } from '../features/winery';

/**
 * WineryPublicOverviewPage Component
 * Pestaña institucional "La bodega" en /bodegas/:id y /bodega/perfil.
 * Presenta la semblanza, terruño geográfico, mapa y resumen de producción.
 */
export default function WineryPublicOverviewPage() {
  const { profile, locationLabel, basePath } = useOutletContext<WineryPublicOutletContext>();
  const resolvedBasePath = basePath || `/bodegas/${profile.id}`;

  return (
    <WineryProfileOverviewContent
      profile={profile}
      locationLabel={locationLabel}
      basePath={resolvedBasePath}
    />
  );
}
