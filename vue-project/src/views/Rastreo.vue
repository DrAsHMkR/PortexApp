<script setup>
import { ref, onMounted, onUnmounted, nextTick } from "vue";
import { useRoute, useRouter } from "vue-router";
import { getCurrentUser } from "../utilidades/auth";
import { supabase, obtenerPortePorId, actualizarUbicacionChofer } from "../utilidades/supabase";

const route = useRoute();
const router = useRouter();

const mapContainer = ref(null);
const cargando = ref(true);
const error = ref("");
const porte = ref(null);
const estado = ref("");
const choferLatLng = ref(null);
const faseViaje = ref("hacia_origen");
const puedeFinalizar = ref(false);
const finalizando = ref(false);
const esModoChofer = ref(false);
const mostrarTrafico = ref(false);
const mostrarTransito = ref(false);
const seguimientoActivo = ref(true);
const objetivoLabel = ref("Origen");
const mostrarModalConfirmacion = ref(false);

let map = null;
let directionsRenderer = null;
let directionsRendererHaciaOrigen = null;
let directionsRendererNavegacion = null;
let markerOrigen = null;
let markerDestino = null;
let markerChofer = null;
let markerObjetivo = null;
let polylineChofer = null;
let channelUbicacion = null;
let channelPorte = null;
let geoWatchId = null;
let rutaHaciaOrigenTimer = null;
let rutaHaciaDestinoTimer = null;
let refrescoMapaInterval = null;
let trafficLayer = null;
let transitLayer = null;
let ultimaPosChofer = null;
let rutaNavegacionTimer = null;

const tripId = route.params.id || route.query.tripId || route.query.id;

function obtenerEstadoTrip(trip) {
  return trip?.status ?? "";
}

async function actualizarEstadoViaje(porteId, nuevoEstado, driverId = null) {
  const payload = { status: nuevoEstado };
  if (driverId) payload.driver_id = driverId;

  const { error } = await supabase
    .from("trips")
    .update(payload)
    .eq("id", porteId);

  if (error) throw error;

  const { data: verificado, error: readError } = await supabase
    .from("trips")
    .select("id, driver_id, status")
    .eq("id", porteId)
    .maybeSingle();

  if (readError) throw readError;
  return verificado;
}

function fmtCoord(lat, lng) {
  if (lat == null || lng == null) return "-";
  return `${Number(lat).toFixed(5)}, ${Number(lng).toFixed(5)}`;
}

function formatTripCode(id) {
  const raw = String(id || "").trim();
  if (!raw) return "PX-000000";
  const compact = raw.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  return `PX-${compact.slice(-6).padStart(6, "0")}`;
}

function inicializarMapa(centro = { lat: -34.6037, lng: -58.3816 }, opts = {}) {
  if (!mapContainer.value) return;
  if (typeof google === "undefined" || !google.maps) {
    error.value = "Google Maps no esta disponible.";
    return;
  }

  const modoChofer = Boolean(opts?.modoChofer);

  map = new google.maps.Map(mapContainer.value, {
    center: centro,
    zoom: modoChofer ? 18 : 13,
    disableDefaultUI: modoChofer,
    clickableIcons: !modoChofer,
    mapTypeControl: !modoChofer ? false : false,
    streetViewControl: false,
    fullscreenControl: false,
    zoomControl: !modoChofer,
    gestureHandling: modoChofer ? "greedy" : "auto",
  });

  if (modoChofer) {
    // Si el chofer/admin arrastra el mapa, dejamos de auto-centrar hasta que presione "Recentrar".
    google.maps.event.addListener(map, "dragstart", () => {
      seguimientoActivo.value = false;
    });

    directionsRendererNavegacion = new google.maps.DirectionsRenderer({
      map,
      suppressMarkers: true,
      preserveViewport: true,
      polylineOptions: {
        strokeColor: "#111111",
        strokeOpacity: 0.9,
        strokeWeight: 5,
      },
    });
  }

  // En modo chofer no dibujamos ruta completa ni UI extra del mapa.
  if (!modoChofer) {
    directionsRenderer = new google.maps.DirectionsRenderer({
      map,
      suppressMarkers: true,
      preserveViewport: true,
    });

    directionsRendererHaciaOrigen = new google.maps.DirectionsRenderer({
      map,
      suppressMarkers: true,
      preserveViewport: true,
      polylineOptions: {
        strokeColor: "#ff7a00",
        strokeOpacity: 0.95,
        strokeWeight: 4,
      },
    });

    polylineChofer = new google.maps.Polyline({
      map,
      geodesic: true,
      strokeColor: "#1f78ff",
      strokeOpacity: 0.9,
      strokeWeight: 4,
    });
  } else {
    directionsRenderer = null;
    directionsRendererHaciaOrigen = null;
    polylineChofer = null;
  }

}

function distanciaMetros(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function esperarGoogleMaps(timeoutMs = 10000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (typeof google !== "undefined" && google.maps) return true;
    await new Promise((resolve) => setTimeout(resolve, 120));
  }
  return false;
}

function dibujarMarcadoresOrigenDestino() {
  if (!map || !porte.value) return;

  const origen = { lat: Number(porte.value.origin_lat), lng: Number(porte.value.origin_lng) };
  const destino = { lat: Number(porte.value.destination_lat), lng: Number(porte.value.destination_lng) };

  markerOrigen = new google.maps.Marker({
    map,
    position: origen,
    title: "Origen",
    label: "O",
  });

  markerDestino = new google.maps.Marker({
    map,
    position: destino,
    title: "Destino",
    label: "D",
  });
}

function dibujarRutaPorte() {
  if (!map || !porte.value || !directionsRenderer) return;

  const origen = { lat: Number(porte.value.origin_lat), lng: Number(porte.value.origin_lng) };
  const destino = { lat: Number(porte.value.destination_lat), lng: Number(porte.value.destination_lng) };

  const service = new google.maps.DirectionsService();
  service.route(
    {
      origin: origen,
      destination: destino,
      travelMode: google.maps.TravelMode.DRIVING,
    },
    (result, status) => {
      if (status === "OK" && result) {
        directionsRenderer.setDirections(result);
        return;
      }

      // Fallback si Directions no responde.
      const bounds = new google.maps.LatLngBounds();
      bounds.extend(origen);
      bounds.extend(destino);
      map.fitBounds(bounds);

      new google.maps.Polyline({
        map,
        path: [origen, destino],
        geodesic: true,
        strokeColor: "#7edb76",
        strokeOpacity: 0.9,
        strokeWeight: 4,
      });
    }
  );
}

function actualizarMarcadorChofer(lat, lng) {
  if (!map) return;
  if (!polylineChofer) return;

  const pos = { lat: Number(lat), lng: Number(lng) };
  const posLatLng = new google.maps.LatLng(pos.lat, pos.lng);
  choferLatLng.value = pos;

  if (!markerChofer) {
    markerChofer = new google.maps.Marker({
      map,
      position: posLatLng,
      title: "Chofer",
      icon: {
        path: google.maps.SymbolPath.CIRCLE,
        scale: 9,
        fillColor: "#1f78ff",
        fillOpacity: 1,
        strokeColor: "#ffffff",
        strokeWeight: 2,
      },
    });
  } else {
    markerChofer.setPosition(posLatLng);
  }

  const path = polylineChofer.getPath();
  path.push(posLatLng);

  actualizarFaseViajeSiCorresponde(pos);

  if (faseViaje.value === "hacia_origen") {
    actualizarRutaChoferAPuntoA(posLatLng);
  } else {
    actualizarRutaChoferAPuntoB(posLatLng);
  }
}

function actualizarFaseViajeSiCorresponde(pos) {
  if (!porte.value) return;
  if (faseViaje.value !== "hacia_origen") return;

  const d = distanciaMetros(
    pos.lat,
    pos.lng,
    Number(porte.value.origin_lat),
    Number(porte.value.origin_lng)
  );

  // Umbral de llegada al Punto A.
  if (d <= 80) {
    faseViaje.value = "hacia_destino";
    if (directionsRendererHaciaOrigen) {
      directionsRendererHaciaOrigen.setDirections({ routes: [] });
    }
    if (directionsRendererNavegacion) {
      directionsRendererNavegacion.setDirections({ routes: [] });
    }
  }
}

function obtenerObjetivoLatLng() {
  if (!porte.value) return null;
  if (faseViaje.value === "hacia_origen") {
    objetivoLabel.value = "Origen";
    return { lat: Number(porte.value.origin_lat), lng: Number(porte.value.origin_lng) };
  }
  objetivoLabel.value = "Destino";
  return { lat: Number(porte.value.destination_lat), lng: Number(porte.value.destination_lng) };
}

function actualizarMarcadorObjetivo() {
  if (!map || !google?.maps) return;
  const objetivo = obtenerObjetivoLatLng();
  if (!objetivo) return;

  const pos = new google.maps.LatLng(objetivo.lat, objetivo.lng);
  const label = faseViaje.value === "hacia_origen" ? "A" : "B";

  if (!markerObjetivo) {
    markerObjetivo = new google.maps.Marker({
      map,
      position: pos,
      title: objetivoLabel.value,
      label,
    });
  } else {
    markerObjetivo.setPosition(pos);
    markerObjetivo.setLabel(label);
    markerObjetivo.setTitle(objetivoLabel.value);
  }
}

function actualizarRutaNavegacionChofer(choferPosLatLng) {
  if (!directionsRendererNavegacion || !porte.value || !google?.maps) return;
  const objetivo = obtenerObjetivoLatLng();
  if (!objetivo) return;

  if (rutaNavegacionTimer) clearTimeout(rutaNavegacionTimer);
  rutaNavegacionTimer = setTimeout(() => {
    const service = new google.maps.DirectionsService();
    service.route(
      {
        origin: choferPosLatLng,
        destination: objetivo,
        travelMode: google.maps.TravelMode.DRIVING,
      },
      (result, status) => {
        if (status === "OK" && result) {
          directionsRendererNavegacion.setDirections(result);
        }
      }
    );
  }, 900);
}

function actualizarRutaChoferAPuntoA(choferPos) {
  if (!directionsRendererHaciaOrigen || !porte.value || !google?.maps) return;
  const origen = {
    lat: Number(porte.value.origin_lat),
    lng: Number(porte.value.origin_lng),
  };

  if (rutaHaciaOrigenTimer) clearTimeout(rutaHaciaOrigenTimer);
  rutaHaciaOrigenTimer = setTimeout(() => {
    const service = new google.maps.DirectionsService();
    service.route(
      {
        origin: choferPos,
        destination: origen,
        travelMode: google.maps.TravelMode.DRIVING,
      },
      (result, status) => {
        if (status === "OK" && result) {
          directionsRendererHaciaOrigen.setDirections(result);
        }
      }
    );
  }, 1200);
}

function actualizarRutaChoferAPuntoB(choferPos) {
  if (!directionsRenderer || !porte.value || !google?.maps) return;
  const destino = {
    lat: Number(porte.value.destination_lat),
    lng: Number(porte.value.destination_lng),
  };

  if (rutaHaciaDestinoTimer) clearTimeout(rutaHaciaDestinoTimer);
  rutaHaciaDestinoTimer = setTimeout(() => {
    const service = new google.maps.DirectionsService();
    service.route(
      {
        origin: choferPos,
        destination: destino,
        travelMode: google.maps.TravelMode.DRIVING,
      },
      (result, status) => {
        if (status === "OK" && result) {
          directionsRenderer.setDirections(result);
        }
      }
    );
  }, 1200);
}

function calcularRumboGrados(from, to) {
  if (!from || !to) return 0;
  const lat1 = (from.lat * Math.PI) / 180;
  const lat2 = (to.lat * Math.PI) / 180;
  const dLng = ((to.lng - from.lng) * Math.PI) / 180;
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  const brng = (Math.atan2(y, x) * 180) / Math.PI;
  return (brng + 360) % 360;
}

function aplicarCapasChofer() {
  if (!map || typeof google === "undefined" || !google.maps) return;
  if (!trafficLayer) trafficLayer = new google.maps.TrafficLayer();
  if (!transitLayer) transitLayer = new google.maps.TransitLayer();

  trafficLayer.setMap(mostrarTrafico.value ? map : null);
  transitLayer.setMap(mostrarTransito.value ? map : null);
}

function toggleTrafico() {
  mostrarTrafico.value = !mostrarTrafico.value;
  aplicarCapasChofer();
}

function toggleTransito() {
  mostrarTransito.value = !mostrarTransito.value;
  aplicarCapasChofer();
}

function recentrarMapaChofer() {
  if (!map || typeof google === "undefined" || !google.maps) return;
  seguimientoActivo.value = true;
  if (ultimaPosChofer?.lat != null && ultimaPosChofer?.lng != null) {
    map.panTo(new google.maps.LatLng(Number(ultimaPosChofer.lat), Number(ultimaPosChofer.lng)));
    map.setZoom(18);
    return;
  }
  const pos = markerChofer?.getPosition?.();
  if (pos) {
    map.panTo(pos);
    map.setZoom(18);
  }
}

function actualizarMarcadorChoferModoChofer(lat, lng, headingDeg = null) {
  if (!map || typeof google === "undefined" || !google.maps) return;

  const pos = { lat: Number(lat), lng: Number(lng) };
  choferLatLng.value = pos;

  const heading =
    typeof headingDeg === "number" && !Number.isNaN(headingDeg)
      ? headingDeg
      : calcularRumboGrados(ultimaPosChofer, pos);

  ultimaPosChofer = pos;

  const posLatLng = new google.maps.LatLng(pos.lat, pos.lng);
  if (seguimientoActivo.value) {
    map.setCenter(posLatLng);
    if (map.getZoom() < 18) map.setZoom(18);
  }

  const icon = {
    path: google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
    scale: 6,
    rotation: heading,
    fillColor: "#111111",
    fillOpacity: 1,
    strokeColor: "#ffffff",
    strokeWeight: 2,
  };

  if (!markerChofer) {
    markerChofer = new google.maps.Marker({
      map,
      position: posLatLng,
      title: "Tu vehículo",
      icon,
      optimized: true,
      zIndex: 999,
    });
  } else {
    markerChofer.setPosition(posLatLng);
    markerChofer.setIcon(icon);
  }

  // Navegación mínima: chofer -> objetivo (A/B)
  actualizarFaseViajeSiCorresponde(pos);
  actualizarMarcadorObjetivo();
  actualizarRutaNavegacionChofer(posLatLng);
}

async function cargarPorte() {
  if (!tripId) {
    error.value = "Falta el ID del porte para rastrear.";
    cargando.value = false;
    return;
  }

  const data = await obtenerPortePorId(tripId);
  if (!data) {
    error.value = "No se pudo cargar el porte.";
    cargando.value = false;
    return;
  }

  porte.value = data;
  estado.value = obtenerEstadoTrip(data);

  // Renderiza el contenedor antes de inicializar el mapa.
  cargando.value = false;
  await nextTick();

  const mapsReady = await esperarGoogleMaps();
  if (!mapsReady) {
    error.value = "Google Maps no termino de cargar. Revisa API key/restricciones.";
    return;
  }

  const centro = {
    lat: Number(data.origin_lat || -34.6037),
    lng: Number(data.origin_lng || -58.3816),
  };

  inicializarMapa(centro, { modoChofer: esModoChofer.value });
  if (!esModoChofer.value) {
    dibujarMarcadoresOrigenDestino();
    dibujarRutaPorte();
  } else {
    aplicarCapasChofer();
    actualizarMarcadorObjetivo();
  }

  if (data.driver_id) {
    const { data: ubicacion } = await supabase
      .from("driver_locations")
      .select("lat, lng, updated_at")
      .eq("driver_id", data.driver_id)
      .maybeSingle();

    if (ubicacion?.lat != null && ubicacion?.lng != null) {
      if (esModoChofer.value) {
        actualizarMarcadorChoferModoChofer(ubicacion.lat, ubicacion.lng, null);
      } else {
        actualizarMarcadorChofer(ubicacion.lat, ubicacion.lng);
      }
    }
  }

}

function suscribirUbicacionChofer() {
  if (!porte.value?.driver_id) return;
  if (channelUbicacion) return;

  channelUbicacion = supabase
    .channel(`rastreo-driver-${porte.value.driver_id}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "driver_locations",
        filter: `driver_id=eq.${porte.value.driver_id}`,
      },
      (payload) => {
        const row = payload.new;
        if (row?.lat != null && row?.lng != null) {
          if (esModoChofer.value) {
            actualizarMarcadorChoferModoChofer(row.lat, row.lng, null);
          } else {
            actualizarMarcadorChofer(row.lat, row.lng);
          }
        }
      }
    )
    .subscribe();
}

function suscribirEstadoPorte() {
  if (!tripId) return;

  channelPorte = supabase
    .channel(`rastreo-trip-${tripId}`)
    .on(
      "postgres_changes",
      {
        event: "UPDATE",
        schema: "public",
        table: "trips",
        filter: `id=eq.${tripId}`,
      },
      (payload) => {
        const estadoNuevo = obtenerEstadoTrip(payload.new);
        if (estadoNuevo) estado.value = estadoNuevo;
      }
    )
    .subscribe();
}

async function refrescarMapa() {
  if (!tripId) return;

  const viajeActual = await obtenerPortePorId(tripId);
  if (viajeActual) {
    porte.value = viajeActual;
    const estadoNuevo = obtenerEstadoTrip(viajeActual);
    if (estadoNuevo) estado.value = estadoNuevo;
  }

  const driverId = porte.value?.driver_id;
  if (!driverId) return;

  // Si el driver_id apareció más tarde, enganchamos realtime en ese momento.
  suscribirUbicacionChofer();

  const { data: ubicacion, error: ubicacionError } = await supabase
    .from("driver_locations")
    .select("lat, lng")
    .eq("driver_id", driverId)
    .maybeSingle();

  if (ubicacionError) {
    console.error("Error refrescando ubicación del chofer:", ubicacionError);
    return;
  }

  if (ubicacion?.lat != null && ubicacion?.lng != null) {
    if (esModoChofer.value) {
      actualizarMarcadorChoferModoChofer(ubicacion.lat, ubicacion.lng, null);
    } else {
      actualizarMarcadorChofer(ubicacion.lat, ubicacion.lng);
    }
  }
}

async function iniciarTrackingSiEsChoferDelPorte() {
  const user = getCurrentUser();
  if (!user?.id || user.role !== "driver") return;
  if (!porte.value) return;

  // Si ya está asignado a otro chofer, no habilitamos modo chofer ni tracking.
  if (porte.value.driver_id && porte.value.driver_id !== user.id) return;

  // Si el viaje aún no quedó asignado, lo reclamamos acá.
  if (!porte.value.driver_id) {
    const actualizado = await actualizarEstadoViaje(
      porte.value.id,
      obtenerEstadoTrip(porte.value) === "pending" ? "in_progress" : obtenerEstadoTrip(porte.value),
      user.id
    );
    if (actualizado?.driver_id) {
      porte.value.driver_id = actualizado.driver_id;
      estado.value = obtenerEstadoTrip(actualizado);
    }
  }

  if (!porte.value.driver_id || porte.value.driver_id !== user.id) return;
  if (!navigator.geolocation) return;

  geoWatchId = navigator.geolocation.watchPosition(
    async (pos) => {
      const { latitude, longitude, heading } = pos.coords;
      await actualizarUbicacionChofer(user.id, latitude, longitude);
      actualizarMarcadorChoferModoChofer(latitude, longitude, heading ?? null);
    },
    (err) => {
      console.error("No se pudo obtener geolocalizacion del chofer:", err);
      alert("No se pudo obtener tu ubicacion. Revisa permisos de geolocalizacion del navegador.");
    },
    {
      enableHighAccuracy: true,
      maximumAge: 5000,
      timeout: 10000,
    }
  );
}

async function intentarFinalizarViaje() {
  console.log("--> Clic detectado en 'Finalizar viaje'");
  if (!porte.value?.id) return;
  
  if (estado.value !== "in_progress") {
    alert("Solo se puede finalizar un viaje en progreso.");
    return;
  }

  // En lugar de window.confirm (que el navegador estaba bloqueando con 'false'),
  // mostramos nuestro modal personalizado.
  mostrarModalConfirmacion.value = true;
}

function procederAlCobro() {
  mostrarModalConfirmacion.value = false;
  console.log("Redirigiendo a pago para el viaje:", porte.value.id);
  router.push(`/payment/${porte.value.id}`);
}

onMounted(async () => {
  const user = getCurrentUser();
  esModoChofer.value = ["driver", "admin"].includes(user?.role);
  puedeFinalizar.value = false;

  await cargarPorte();
  if (porte.value) {
    suscribirEstadoPorte();
    if (esModoChofer.value) {
      // Driver reporta ubicación; admin solo observa con la misma vista.
      if (user?.role === "driver") {
        await iniciarTrackingSiEsChoferDelPorte();
      } else {
        suscribirUbicacionChofer();
        refrescoMapaInterval = setInterval(refrescarMapa, 5000);
      }

      puedeFinalizar.value =
        (user?.role === "admin" || (user?.role === "driver" && porte.value?.driver_id === user?.id)) &&
        estado.value === "in_progress";
    } else {
      // Cliente: mantiene la UI actual (ruta completa + movimiento realtime).
      suscribirUbicacionChofer();
      refrescoMapaInterval = setInterval(refrescarMapa, 5000);
    }
  }
});

onUnmounted(() => {
  if (rutaHaciaOrigenTimer) clearTimeout(rutaHaciaOrigenTimer);
  if (rutaHaciaDestinoTimer) clearTimeout(rutaHaciaDestinoTimer);
  if (rutaNavegacionTimer) clearTimeout(rutaNavegacionTimer);
  if (channelUbicacion) supabase.removeChannel(channelUbicacion);
  if (channelPorte) supabase.removeChannel(channelPorte);
  if (geoWatchId != null && navigator.geolocation) {
    navigator.geolocation.clearWatch(geoWatchId);
  }
  if (refrescoMapaInterval) clearInterval(refrescoMapaInterval);
  if (trafficLayer) trafficLayer.setMap(null);
  if (transitLayer) transitLayer.setMap(null);
});
</script>

<template>
  <div class="rastreo-page">
    <header class="rastreo-header">
      <button class="volver-btn glass-btn" @click="router.back()">
        <span class="icon">←</span>
      </button>
      <div class="header-title glass-card-mini">
        <h1>Rastreo del Porte</h1>
      </div>
      <button
        v-if="puedeFinalizar"
        class="finalizar-btn shimmer-btn"
        :disabled="estado !== 'in_progress' || finalizando"
        @click.stop="intentarFinalizarViaje"
      >
        {{ finalizando ? "Finalizando..." : "Finalizar viaje" }}
      </button>
    </header>

    <div v-if="cargando" class="estado-box glass-card">
      <div class="loader-spin"></div>
      <p>Cargando rastreo...</p>
    </div>
    <div v-else-if="error" class="estado-box error glass-card">{{ error }}</div>

    <template v-else>
      <div class="info-panel glass-card">
        <div class="panel-handle"></div>
        <div class="trip-meta">
          <div class="meta-row">
            <span class="meta-label">Porte</span>
            <span class="meta-value" :title="`ID real: ${porte?.id || ''}`">{{ formatTripCode(porte?.id) }}</span>
          </div>
          <div class="meta-row">
            <span class="meta-label">Estado</span>
            <span :class="['badge', estado]">{{ estado }}</span>
          </div>
        </div>
        
        <div class="route-info">
          <div class="route-point">
            <div class="dot origin"></div>
            <div class="address">
              <span class="label">Origen</span>
              <p>{{ porte?.origin_name || fmtCoord(porte?.origin_lat, porte?.origin_lng) }}</p>
            </div>
          </div>
          <div class="connector-line"></div>
          <div class="route-point">
            <div class="dot dest"></div>
            <div class="address">
              <span class="label">Destino</span>
              <p>{{ porte?.destination_name || fmtCoord(porte?.destination_lat, porte?.destination_lng) }}</p>
            </div>
          </div>
        </div>

        <div class="driver-info" v-if="choferLatLng">
          <div class="driver-icon">🚛</div>
          <div class="driver-status">
            <span class="label">Ubicación Chofer</span>
            <p>{{ fmtCoord(choferLatLng.lat, choferLatLng.lng) }} (Coord)</p>
          </div>
        </div>
      </div>

      <div v-if="esModoChofer" class="capas-chofer">
        <button class="capa-btn glass-btn" :class="{ on: mostrarTrafico }" @click="toggleTrafico">
          🚦 Tráfico
        </button>
        <button class="capa-btn glass-btn" :class="{ on: mostrarTransito }" @click="toggleTransito">
          🚏 Señales
        </button>
        <button
          class="capa-btn glass-btn"
          :class="{ on: seguimientoActivo }"
          :title="seguimientoActivo ? 'Siguiendo el vehículo' : 'Mapa libre. Presiona para volver a centrar.'"
          @click="recentrarMapaChofer"
        >
          🎯 Recentrar
        </button>
      </div>

      <div ref="mapContainer" class="mapa"></div>

      <!-- Modal de Confirmación Custom -->
      <div v-if="mostrarModalConfirmacion" class="modal-overlay">
        <div class="modal-content glass-card">
          <h2>Finalizar Viaje</h2>
          <p>¿Deseas finalizar el viaje y proceder al cobro?</p>
          <div class="modal-actions">
            <button class="cancel-btn glass-btn" @click="mostrarModalConfirmacion = false">Cancelar</button>
            <button class="confirm-btn shimmer-btn" @click="procederAlCobro">Proceder</button>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;800&display=swap');

.rastreo-page {
  position: relative;
  height: 100vh;
  background: #f4f6f9;
  font-family: "Montserrat", sans-serif;
  overflow: hidden;
}

.glass-card {
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.5);
  box-shadow: 0 8px 32px 0 rgba(31, 38, 135, 0.07);
  border-radius: 24px;
}

.glass-card-mini {
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(8px);
  border-radius: 20px;
  padding: 8px 16px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.05);
}

.glass-btn {
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.5);
  box-shadow: 0 4px 12px rgba(0,0,0,0.08);
  border-radius: 50px;
  cursor: pointer;
  transition: all 0.2s;
}

.glass-btn:active {
  transform: scale(0.95);
}

/* HEADER */
.rastreo-header {
  position: absolute;
  top: 16px;
  left: 16px;
  right: 16px;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: space-between;
  pointer-events: none;
}

.rastreo-header > * {
  pointer-events: auto;
}

.header-title h1 {
  font-size: 0.9rem;
  margin: 0;
  font-weight: 700;
  color: #333;
}

.volver-btn {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.2rem;
  color: #333;
}

.finalizar-btn {
  background: #111111;
  color: #ffffff;
  border: none;
  border-radius: 20px;
  padding: 10px 16px;
  font-weight: 700;
  font-size: 0.8rem;
  cursor: pointer;
  box-shadow: 0 4px 15px rgba(0,0,0,0.2);
  transition: transform 0.2s;
}

.finalizar-btn:active:not(:disabled) {
  transform: scale(0.95);
}

.finalizar-btn:disabled {
  background: #666;
  cursor: not-allowed;
  animation: none;
  opacity: 0.7;
}

.shimmer-btn {
  background: linear-gradient(90deg, #111 0%, #333 50%, #111 100%);
  background-size: 200% 100%;
  animation: shimmer 3s infinite linear;
}

@keyframes shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}

/* MAPA FULLSCREEN*/ 
.mapa {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 1;
}

/* PANEL INFERIOR FLOTANTE*/ 
.info-panel {
  position: absolute;
  bottom: 20px;
  left: 16px;
  right: 16px;
  padding: 20px;
  z-index: 15;
  animation: slideUp 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}

@keyframes slideUp {
  from { transform: translateY(100px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}

.panel-handle {
  width: 40px;
  height: 4px;
  background: #e0e0e0;
  border-radius: 2px;
  margin: 0 auto 15px;
}

.trip-meta {
  display: flex;
  justify-content: space-between;
  margin-bottom: 20px;
  padding-bottom: 15px;
  border-bottom: 1px solid rgba(0,0,0,0.05);
}

.meta-row {
  display: flex;
  flex-direction: column;
}

.meta-label {
  font-size: 0.7rem;
  color: #888;
  font-weight: 600;
  text-transform: uppercase;
  margin-bottom: 4px;
}

.meta-value {
  font-weight: 800;
  color: #333;
}

.badge {
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
}

.badge.in_progress { background: #E3F2FD; color: #1565C0; }
.badge.pending { background: #FFF8E1; color: #F57F17; }
.badge.completed { background: #E8F5E9; color: #2E7D32; }

.route-info {
  position: relative;
  margin-bottom: 20px;
}

.connector-line {
  position: absolute;
  left: 6px;
  top: 15px;
  bottom: 35px;
  width: 2px;
  background: #eee;
  z-index: 0;
}

.route-point {
  display: flex;
  align-items: flex-start;
  gap: 15px;
  margin-bottom: 15px;
  position: relative;
  z-index: 1;
}

.dot {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 2px solid white;
  box-shadow: 0 0 0 2px #eee;
  margin-top: 4px;
  flex-shrink: 0;
}

.dot.origin { background: #7EDB76; box-shadow: 0 0 0 2px #7EDB76; }
.dot.dest { background: #000; box-shadow: 0 0 0 2px #000; }

.address p {
  margin: 0;
  font-size: 0.9rem;
  font-weight: 600;
  color: #333;
}

.address .label {
  font-size: 0.7rem;
  color: #999;
  display: block;
  margin-bottom: 2px;
}

.driver-info {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #f9f9f9;
  padding: 12px;
  border-radius: 16px;
}

.driver-icon {
  font-size: 1.5rem;
}

.driver-status p {
  margin: 0;
  font-size: 0.9rem;
  font-weight: 700;
  color: #333;
}

.driver-status .label {
  font-size: 0.7rem;
  color: #888;
  display: block;
}

.capas-chofer {
  position: absolute;
  top: 80px;
  left: 16px;
  z-index: 18;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.capa-btn {
  padding: 8px 16px;
  font-size: 0.8rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  gap: 6px;
  color: #555;
  justify-content: flex-start;
  width: fit-content;
}

.capa-btn.on {
  background: #111111;
  color: #ffffff;
  border-color: #111;
}

/* BOXES */
.estado-box {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 30;
  text-align: center;
  padding: 30px;
  min-width: 200px;
}

.estado-box.error {
  color: #D32F2F;
  border-left: 4px solid #D32F2F;
}

.loader-spin {
  width: 30px;
  height: 30px;
  border: 3px solid #eee;
  border-top-color: #7EDB76;
  border-radius: 50%;
  animation: spin 1s infinite linear;
  margin: 0 auto 10px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* MODAL DE CONFIRMACIÓN */
.modal-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0,0,0,0.4);
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  animation: fadeIn 0.2s ease;
}

.modal-content {
  padding: 30px 20px;
  text-align: center;
  max-width: 320px;
  width: 90%;
  animation: popIn 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}

.modal-content h2 {
  margin-top: 0;
  font-size: 1.3rem;
  color: #111;
  font-weight: 800;
}

.modal-content p {
  font-size: 0.9rem;
  color: #555;
  margin-bottom: 25px;
  font-weight: 600;
}

.modal-actions {
  display: flex;
  justify-content: center;
  gap: 12px;
}

.modal-actions .cancel-btn {
  padding: 10px 20px;
  font-size: 0.85rem;
  font-weight: 700;
  color: #555;
  border-radius: 20px;
}

.modal-actions .confirm-btn {
  padding: 10px 20px;
  font-size: 0.85rem;
  font-weight: 700;
  color: #fff;
  background: #111;
  border: none;
  border-radius: 20px;
  cursor: pointer;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes popIn {
  from { transform: scale(0.9); opacity: 0; }
  to { transform: scale(1); opacity: 1; }
}
</style>
