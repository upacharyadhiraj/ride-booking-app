import { Navigation } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';

export default function RouteCard({ source, destination, vehicleType, distanceKm, distanceMethod, estimatedFare, title = 'Trip Route Summary' }) {
  return (
    <div className="route-card">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Navigation size={18} color="#22d3ee" />
          <span className="font-semibold" style={{ fontSize: '0.95rem' }}>{title}</span>
        </div>
        {vehicleType && (
          <span className="badge" style={{ background: 'rgba(255,255,255,0.14)', color: '#e2e8f0' }}>
            {vehicleType}
          </span>
        )}
      </div>

      <div className="route-stops">
        <div className="route-stop">
          <span className="route-dot route-dot-pickup" />
          <div className="text-xs" style={{ color: '#94a3b8' }}>PICKUP</div>
          <div className="font-semibold" style={{ color: '#fff' }}>{source || 'Select pickup location'}</div>
        </div>
        <div className="route-stop mt-2">
          <span className="route-dot route-dot-dropoff" />
          <div className="text-xs" style={{ color: '#94a3b8' }}>DESTINATION</div>
          <div className="font-semibold" style={{ color: '#fff' }}>{destination || 'Select destination'}</div>
        </div>
      </div>

      {(distanceKm != null || estimatedFare != null) && (
        <div
          className="flex justify-between items-center mt-4 pt-3"
          style={{ borderTop: '1px solid rgba(255,255,255,0.12)', paddingTop: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}
        >
          <div>
            <div className="text-xs" style={{ color: '#94a3b8' }}>Estimated Distance</div>
            <div className="font-bold" style={{ color: '#67e8f9', fontSize: '1.05rem' }}>
              {distanceKm != null ? `${distanceKm} km` : '—'}
            </div>
            {distanceMethod && (
              <div className="text-xs" style={{ color: '#64748b' }}>
                {distanceMethod === 'HAVERSINE_COORDINATES' ? 'Coordinate Haversine × 1.25' : 'Route estimate'}
              </div>
            )}
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="text-xs" style={{ color: '#94a3b8' }}>Estimated Fare</div>
            <div className="font-bold" style={{ color: '#fff', fontSize: '1.35rem' }}>
              {formatCurrency(estimatedFare)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
