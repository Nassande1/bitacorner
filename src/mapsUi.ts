import {
  centerMapOnUserLocation,
  hasMapsApiKey,
  mountInteractiveMap,
  resetMapsStateOnUnmount,
  searchNearbyMeetupSpots,
  type SelectedMapPlace,
} from './maps';

export interface MapsUiContext {
  container: HTMLElement;
  escapeHtml: (input: string) => string;
  toast: (message: string) => void;
  onBack: () => void;
  onUsePlaceInPost?: (place: SelectedMapPlace) => void;
  titleLabel: string;
}

export async function renderMapsExplorer(ctx: MapsUiContext): Promise<void> {
  const esc = ctx.escapeHtml;
  resetMapsStateOnUnmount();

  ctx.container.innerHTML = `
    <div style="display:flex;gap:16px;align-items:center;border-bottom:1px solid #e9edeb;padding:3px 0 14px">
      <button class="icon-btn" id="maps-back-btn" aria-label="Back">←</button>
      <div style="flex:1">
        <b>${esc(ctx.titleLabel)}</b>
        <div style="font-size:11px;color:#718078">Search meetup spots & places powered by Google Maps</div>
      </div>
    </div>
    <div style="padding:14px 0">
      ${
        !hasMapsApiKey()
          ? `<div class="member">
               <div class="notice">Google Maps API key is initializing or unavailable in this environment. Refresh once the key finishes provisioning.</div>
             </div>`
          : `
            <div class="ws-card">
              <div id="bc-map-autocomplete-host" style="margin-bottom:10px"></div>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button type="button" class="btn" id="bc-map-nearme-btn">Use My Location</button>
                <button type="button" class="btn primary" id="bc-map-nearby-btn">Find Nearby Meetup Cafes</button>
              </div>
              <div id="bc-map-status" style="margin-top:8px;font-size:12px;color:#5e6c64"></div>
            </div>
            <div id="bc-map-canvas" style="margin-top:12px;width:100%;height:340px;border-radius:14px;overflow:hidden;border:1px solid #e2eae5;background:#eef3f0"></div>
            <div id="bc-map-selected-card" style="margin-top:12px"></div>
            <div id="bc-map-nearby-list" style="margin-top:10px"></div>
          `
      }
    </div>
  `;

  document.getElementById('maps-back-btn')?.addEventListener('click', () => {
    resetMapsStateOnUnmount();
    ctx.onBack();
  });

  if (!hasMapsApiKey()) return;

  const mapEl = document.getElementById('bc-map-canvas');
  const acHost = document.getElementById('bc-map-autocomplete-host');
  const statusEl = document.getElementById('bc-map-status');
  const selectedCardEl = document.getElementById('bc-map-selected-card');
  const nearbyListEl = document.getElementById('bc-map-nearby-list');

  if (!mapEl || !acHost) return;

  const renderSelectedCard = (place: SelectedMapPlace) => {
    if (!selectedCardEl) return;
    selectedCardEl.innerHTML = `
      <div class="member" style="margin:0">
        <div style="font-weight:800;font-size:14px;color:#17211e">${esc(place.displayName)}</div>
        ${place.formattedAddress ? `<div style="font-size:12px;color:#4f5c55;margin-top:4px">${esc(place.formattedAddress)}</div>` : ''}
        <div style="font-size:11px;color:#718078;margin-top:4px">${place.lat.toFixed(5)}, ${place.lng.toFixed(5)}</div>
        ${
          ctx.onUsePlaceInPost
            ? `<button type="button" class="btn primary" id="bc-map-share-post-btn" style="margin-top:10px">Share Place on Timeline</button>`
            : ''
        }
      </div>
    `;
    document.getElementById('bc-map-share-post-btn')?.addEventListener('click', () => {
      ctx.onUsePlaceInPost?.(place);
    });
  };

  try {
    await mountInteractiveMap({
      mapContainer: mapEl,
      autocompleteHost: acHost,
      onPlaceSelected: (place) => {
        renderSelectedCard(place);
        if (statusEl) statusEl.textContent = `Selected: ${place.displayName}`;
      },
      onQuotaOrError: (msg) => {
        if (statusEl) statusEl.textContent = msg;
      },
    });
  } catch (err: unknown) {
    if (statusEl) {
      statusEl.textContent = err instanceof Error ? err.message : 'Unable to load map right now.';
    }
    return;
  }

  document.getElementById('bc-map-nearme-btn')?.addEventListener('click', async () => {
    if (statusEl) statusEl.textContent = 'Checking your browser location...';
    try {
      const coords = await centerMapOnUserLocation();
      if (statusEl) {
        statusEl.textContent = `Centered at ${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`;
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Location access was unavailable or declined.';
      if (statusEl) statusEl.textContent = msg;
      ctx.toast(msg);
    }
  });

  document.getElementById('bc-map-nearby-btn')?.addEventListener('click', async () => {
    if (statusEl) statusEl.textContent = 'Searching nearby cafes & libraries...';
    try {
      const spots = await searchNearbyMeetupSpots();
      if (!nearbyListEl) return;
      if (!spots.length) {
        if (statusEl) statusEl.textContent = 'No cafes or libraries found right in this area.';
        nearbyListEl.innerHTML = '';
        return;
      }
      if (statusEl) statusEl.textContent = `Showing ${spots.length} nearby meetup spot(s).`;
      nearbyListEl.innerHTML = spots
        .map(
          (s, idx) => `
          <div class="ws-row">
            <div style="flex:1;min-width:0">
              <div style="font-weight:700;font-size:13px">${esc(s.displayName)}</div>
              <div style="font-size:11px;color:#718078">${esc(s.formattedAddress || 'Address unavailable')}</div>
            </div>
            <button type="button" class="btn" data-select-nearby="${idx}" style="padding:5px 9px;font-size:11px">Select</button>
          </div>`
        )
        .join('');
      nearbyListEl.querySelectorAll<HTMLButtonElement>('[data-select-nearby]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.selectNearby);
          const spot = spots[idx];
          if (spot) renderSelectedCard(spot);
        });
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Unable to search nearby spots right now.';
      if (statusEl) statusEl.textContent = msg;
    }
  });
}
