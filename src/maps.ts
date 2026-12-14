/// <reference types="google.maps" />
import { importLibrary, setOptions } from '@googlemaps/js-api-loader';

export interface SelectedMapPlace {
  placeId: string;
  displayName: string;
  formattedAddress: string;
  lat: number;
  lng: number;
}

const ATTRIBUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';
const QUOTA_EVENT_NAME = 'gmp-quota-exceeded';

let quotaHooksInstalled = false;
let mapsOptionsConfigured = false;
let mapInstance: google.maps.Map | null = null;
let primaryMarker: google.maps.marker.AdvancedMarkerElement | null = null;
let nearbyMarkers: google.maps.marker.AdvancedMarkerElement[] = [];
let sharedInfoWindow: google.maps.InfoWindow | null = null;
let nearbySearchInFlight = false;

export function notifyMapsQuotaExceeded(): void {
  window.dispatchEvent(new CustomEvent(QUOTA_EVENT_NAME));
}

export function isQuotaExceededError(err: unknown): boolean {
  if (!err) return false;
  if (typeof err === 'object') {
    const rec = err as { status?: unknown; code?: unknown; message?: unknown };
    if (rec.status === 429) return true;
    const statusStr = String(rec.status ?? '').toUpperCase();
    const codeStr = String(rec.code ?? '').toUpperCase();
    if (
      statusStr === 'RESOURCE_EXHAUSTED' ||
      statusStr === 'OVER_QUERY_LIMIT' ||
      codeStr === 'RESOURCE_EXHAUSTED' ||
      codeStr === 'OVER_QUERY_LIMIT'
    ) {
      return true;
    }
  }
  const msg = String(
    err instanceof Error ? err.message : typeof err === 'string' ? err : JSON.stringify(err)
  );
  return (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('OverQuotaMapError') ||
    msg.includes('QuotaExceededError') ||
    msg.includes(' 429 ')
  );
}

// Tier 1 global root-level quota & auth failure listener for Demo Key specialization.
export function installMapsQuotaDefense(): void {
  if (quotaHooksInstalled || typeof window === 'undefined') return;
  quotaHooksInstalled = true;

  (window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
    notifyMapsQuotaExceeded();
  };

  const origError = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    origError(...args);
    const msg = args.map((a) => String(a)).join(' ');
    if (msg.includes('OverQuotaMapError') || msg.includes('QuotaExceededError')) {
      notifyMapsQuotaExceeded();
    }
  };
}

export function hasMapsApiKey(): boolean {
  return Boolean((import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim());
}

function ensureLoaderConfigured(): void {
  const apiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error('Google Maps API key is not configured yet.');
  }
  if (!mapsOptionsConfigured) {
    setOptions({
      key: apiKey,
      v: 'weekly',
    });
    mapsOptionsConfigured = true;
  }
}

function clearNearbyMarkers(): void {
  for (const m of nearbyMarkers) {
    m.map = null;
  }
  nearbyMarkers = [];
}

function renderInfoWindowDom(title: string, subtitle: string): HTMLElement {
  const box = document.createElement('div');
  box.style.fontFamily = 'inherit';
  box.style.maxWidth = '220px';

  const heading = document.createElement('div');
  heading.style.fontWeight = '750';
  heading.style.fontSize = '13px';
  heading.style.color = '#17211e';
  heading.textContent = title;
  box.appendChild(heading);

  if (subtitle) {
    const addr = document.createElement('div');
    addr.style.fontSize = '12px';
    addr.style.color = '#5e6b64';
    addr.style.marginTop = '3px';
    addr.textContent = subtitle;
    box.appendChild(addr);
  }
  return box;
}

export async function mountInteractiveMap(params: {
  mapContainer: HTMLElement;
  autocompleteHost: HTMLElement;
  onPlaceSelected?: (place: SelectedMapPlace) => void;
  onQuotaOrError?: (message: string) => void;
}): Promise<google.maps.Map> {
  installMapsQuotaDefense();
  ensureLoaderConfigured();

  const { Map } = (await importLibrary('maps')) as google.maps.MapsLibrary;
  const { InfoWindow } = (await importLibrary('maps')) as google.maps.MapsLibrary;
  const { AdvancedMarkerElement } = (await importLibrary('marker')) as google.maps.MarkerLibrary;
  const { PlaceAutocompleteElement } = (await importLibrary('places')) as google.maps.PlacesLibrary;

  // Center defaults to Kampala (localized Bitacorner hub) until user searches or shares location.
  const initialCenter = { lat: 0.3476, lng: 32.5825 };

  clearNearbyMarkers();
  const mapOptions = {
    center: initialCenter,
    zoom: 12,
    mapId: 'DEMO_MAP_ID',
    mapTypeControl: false,
    streetViewControl: false,
    fullscreenControl: false,
    gestureHandling: 'greedy',
    internalUsageAttributionIds: [ATTRIBUTION_ID],
  } as google.maps.MapOptions;

  mapInstance = new Map(params.mapContainer, mapOptions);
  sharedInfoWindow = new InfoWindow();
  primaryMarker = new AdvancedMarkerElement({
    map: mapInstance,
    title: 'Selected location',
  });

  // Mount Places API (New) PlaceAutocompleteElement imperatively.
  params.autocompleteHost.replaceChildren();
  const autocomplete = new PlaceAutocompleteElement();
  autocomplete.setAttribute('internal-usage-attribution-ids', ATTRIBUTION_ID);
  autocomplete.style.width = '100%';
  autocomplete.style.display = 'block';
  params.autocompleteHost.appendChild(autocomplete);

  mapInstance.addListener('idle', () => {
    const bounds = mapInstance?.getBounds();
    if (bounds) {
      autocomplete.locationBias = bounds;
    }
  });

  autocomplete.addEventListener('gmp-select', async (event: Event) => {
    const selectEvent = event as unknown as {
      placePrediction?: google.maps.places.PlacePrediction;
    };
    const prediction = selectEvent.placePrediction;
    if (!prediction || !mapInstance || !primaryMarker || !sharedInfoWindow) return;

    try {
      const place = prediction.toPlace();
      await place.fetchFields({
        fields: ['id', 'displayName', 'formattedAddress', 'location', 'viewport'],
      });

      const loc = place.location;
      if (!loc) return;

      const lat = typeof loc.lat === 'function' ? loc.lat() : Number(loc.lat);
      const lng = typeof loc.lng === 'function' ? loc.lng() : Number(loc.lng);
      const displayName = place.displayName || 'Selected Place';
      const formattedAddress = place.formattedAddress || '';

      if (place.viewport) {
        mapInstance.fitBounds(place.viewport);
      } else {
        mapInstance.setCenter({ lat, lng });
        mapInstance.setZoom(15);
      }

      primaryMarker.position = { lat, lng };
      primaryMarker.title = displayName;
      sharedInfoWindow.setContent(renderInfoWindowDom(displayName, formattedAddress));
      sharedInfoWindow.open({
        map: mapInstance,
        anchor: primaryMarker,
        shouldFocus: false,
      });

      params.onPlaceSelected?.({
        placeId: place.id || '',
        displayName,
        formattedAddress,
        lat,
        lng,
      });
    } catch (err: unknown) {
      if (isQuotaExceededError(err)) {
        notifyMapsQuotaExceeded();
      }
      params.onQuotaOrError?.(
        err instanceof Error ? err.message : 'Unable to fetch details for this place.'
      );
    }
  });

  return mapInstance;
}

export async function centerMapOnUserLocation(): Promise<{ lat: number; lng: number }> {
  if (!navigator.geolocation) {
    throw new Error('Geolocation is not supported in this browser.');
  }
  const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 10000,
    });
  });

  const coords = {
    lat: pos.coords.latitude,
    lng: pos.coords.longitude,
  };

  if (mapInstance && primaryMarker && sharedInfoWindow) {
    mapInstance.setCenter(coords);
    mapInstance.setZoom(14);
    primaryMarker.position = coords;
    primaryMarker.title = 'Your current location';
    sharedInfoWindow.setContent(renderInfoWindowDom('Your current location', 'Centered via device GPS'));
    sharedInfoWindow.open({
      map: mapInstance,
      anchor: primaryMarker,
      shouldFocus: false,
    });
  }

  return coords;
}

export async function searchNearbyMeetupSpots(
  center?: { lat: number; lng: number }
): Promise<SelectedMapPlace[]> {
  if (!mapInstance) {
    throw new Error('Map is not ready yet.');
  }
  if (nearbySearchInFlight) return [];
  nearbySearchInFlight = true;

  try {
    ensureLoaderConfigured();
    const { Place } = (await importLibrary('places')) as google.maps.PlacesLibrary;
    const { AdvancedMarkerElement } = (await importLibrary('marker')) as google.maps.MarkerLibrary;

    const mapCenter = mapInstance.getCenter();
    const targetCenter = center ?? {
      lat: mapCenter?.lat() ?? 0.3476,
      lng: mapCenter?.lng() ?? 32.5825,
    };

    const request: google.maps.places.SearchNearbyRequest = {
      fields: ['id', 'displayName', 'formattedAddress', 'location'],
      locationRestriction: {
        center: targetCenter,
        radius: 2500,
      },
      includedPrimaryTypes: ['cafe', 'coffee_shop', 'library'],
      maxResultCount: 8,
    };

    const { places } = await Place.searchNearby(request);
    clearNearbyMarkers();

    const results: SelectedMapPlace[] = [];
    for (const p of places ?? []) {
      if (!p.location) continue;
      const lat = typeof p.location.lat === 'function' ? p.location.lat() : Number(p.location.lat);
      const lng = typeof p.location.lng === 'function' ? p.location.lng() : Number(p.location.lng);
      const item: SelectedMapPlace = {
        placeId: p.id || '',
        displayName: p.displayName || 'Nearby Spot',
        formattedAddress: p.formattedAddress || '',
        lat,
        lng,
      };
      results.push(item);

      const marker = new AdvancedMarkerElement({
        map: mapInstance,
        position: { lat, lng },
        title: item.displayName,
      });
      marker.addListener('click', () => {
        if (!mapInstance || !sharedInfoWindow) return;
        sharedInfoWindow.setContent(renderInfoWindowDom(item.displayName, item.formattedAddress));
        sharedInfoWindow.open({
          map: mapInstance,
          anchor: marker,
          shouldFocus: false,
        });
      });
      nearbyMarkers.push(marker);
    }

    return results;
  } catch (err: unknown) {
    if (isQuotaExceededError(err)) {
      notifyMapsQuotaExceeded();
    }
    throw err;
  } finally {
    nearbySearchInFlight = false;
  }
}

export function resetMapsStateOnUnmount(): void {
  clearNearbyMarkers();
  if (primaryMarker) {
    primaryMarker.map = null;
    primaryMarker = null;
  }
  if (sharedInfoWindow) {
    sharedInfoWindow.close();
    sharedInfoWindow = null;
  }
  mapInstance = null;
}
