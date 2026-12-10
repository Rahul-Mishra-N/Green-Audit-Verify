import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapPin, AlertTriangle, Navigation, ShieldCheck } from "lucide-react";

const CHECKPOINTS = [
  { name: "Joda Gate (Origin)", lat: 22.0125, lon: 85.4320, status: "Origin Hub" },
  { name: "Barbil Checkpost", lat: 22.1167, lon: 85.3833, status: "High Vigilance" },
  { name: "Sukinda Gate (NH-53)", lat: 20.9712, lon: 85.9154, status: "Active" },
  { name: "Talcher Gate", lat: 20.9501, lon: 85.2168, status: "High Risk" },
  { name: "Paradip Port Gate", lat: 20.2654, lon: 86.6765, status: "Destination" },
];

const AUTHORIZED_ROUTE = [
  [22.0125, 85.4320],
  [21.6360, 85.5810],
  [21.2500, 85.8200],
  [20.9712, 85.9154],
  [20.6800, 86.2500],
  [20.2654, 86.6765],
];

const DEVIATION_ROUTE = [
  [22.0125, 85.4320],
  [21.6360, 85.5810],
  [21.4800, 85.3900],
  [21.3950, 85.3100],
];

export function MiningMapTab() {
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const truckMarkerRef = useRef(null);
  const deviationLayerRef = useRef(null);

  const [mode, setMode] = useState("normal");
  const [telemetry, setTelemetry] = useState({
    vehicle: "OD02AB1234",
    passId: "OD-ETP-9010",
    speed: "48 km/h",
    corridor: "NH-20 / NH-53 Joda-Paradip Corridor",
    alert: null,
  });

  useEffect(() => {
    if (mapInstance.current || !mapRef.current) return;

    const map = L.map(mapRef.current, { zoomControl: true }).setView([21.15, 85.95], 8);

    L.tileLayer("https://openstreetmap.org{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: "&copy; OpenStreetMap",
    }).addTo(map);

    L.polyline(AUTHORIZED_ROUTE, {
      color: "#10b981",
      weight: 5,
      opacity: 0.9,
    }).addTo(map).bindPopup("<b>Authorized i3MS Corridor</b><br/>Joda Mines to Paradip Port");

    CHECKPOINTS.forEach((cp) => {
      const color = cp.status.includes("High") ? "#ef4444" : "#38bdf8";
      L.circleMarker([cp.lat, cp.lon], {
        radius: 9,
        fillColor: color,
        color: "#0f172a",
        weight: 2,
        fillOpacity: 1,
      }).addTo(map).bindPopup(`<b>${cp.name}</b><br/>Status: ${cp.status}`);
    });

    const truckIcon = L.divIcon({
      className: "",
      html: `<div style="background:#10b981;color:#090d16;font-weight:bold;padding:3px 8px;border-radius:999px;font-size:11px;border:2px solid #fff;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,0.6);">TRUCK OD02AB1234</div>`,
    });
    truckMarkerRef.current = L.marker([21.2500, 85.8200], { icon: truckIcon }).addTo(map);

    setTimeout(() => map.invalidateSize(), 200);
    mapInstance.current = map;

    return () => {
      map.remove();
      mapInstance.current = null;
    };
  }, []);

  const simulateNormal = () => {
    setMode("normal");
    if (deviationLayerRef.current && mapInstance.current) {
      mapInstance.current.removeLayer(deviationLayerRef.current);
      deviationLayerRef.current = null;
    }
    if (truckMarkerRef.current) {
      truckMarkerRef.current.setLatLng([20.9712, 85.9154]);
    }
    if (mapInstance.current) mapInstance.current.setView([21.15, 85.95], 8);
    setTelemetry({
      vehicle: "OD02AB1234",
      passId: "OD-ETP-9010",
      speed: "52 km/h",
      corridor: "NH-53 Sukinda Checkpost (On-Route)",
      alert: null,
    });
  };

  const simulateForestDeviation = () => {
    setMode("deviation");
    if (!mapInstance.current) return;

    if (deviationLayerRef.current) {
      mapInstance.current.removeLayer(deviationLayerRef.current);
    }

    const group = L.layerGroup();
    L.polyline(DEVIATION_ROUTE, {
      color: "#ef4444",
      weight: 5,
      dashArray: "8, 8",
    }).addTo(group);

    L.circle([21.3950, 85.3100], {
      radius: 7500,
      color: "#ef4444",
      fillColor: "#ef4444",
      fillOpacity: 0.3,
    }).addTo(group).bindPopup("<b>GEOFENCE BREACH</b><br/>Keonjhar Reserve Forest Buffer");

    group.addTo(mapInstance.current);
    deviationLayerRef.current = group;

    if (truckMarkerRef.current) {
      truckMarkerRef.current.setLatLng([21.3950, 85.3100]);
    }
    mapInstance.current.setView([21.52, 85.45], 9);

    setTelemetry({
      vehicle: "OD02AB1234",
      passId: "OD-ETP-9010",
      speed: "14 km/h (Off-Road Trail)",
      corridor: "BREACH: 18.4 km off NH-20 inside Forest Buffer",
      alert: "CRITICAL GEOFENCE VIOLATION: Vehicle deviated onto forest bypass toward unauthorized stockyard!",
    });
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-5">
      <style>{`
        .leaflet-tile-pane { filter: invert(100%) hue-rotate(180deg) brightness(95%) contrast(90%); }
        .leaflet-container { background: #0f172a; }
      `}</style>

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-emerald-400 flex items-center gap-2">
            <Navigation className="w-5 h-5" /> Odisha Live Mineral Corridor &amp; Geofence Monitor
          </h2>
          <p className="text-xs text-slate-400">
            Tracks GPS telemetry along Joda &rarr; Keonjhar &rarr; Sukinda &rarr; Paradip Port and flags forest deviations.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={simulateNormal}
            className={"px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 " + (mode === "normal" ? "bg-emerald-500 text-slate-950" : "bg-slate-800 text-slate-300")}
          >
            <ShieldCheck className="w-4 h-4" /> Normal NH-53 Transit
          </button>
          <button
            type="button"
            onClick={simulateForestDeviation}
            className={"px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 " + (mode === "deviation" ? "bg-red-500 text-white animate-pulse" : "bg-red-500/20 text-red-300 border border-red-500/40")}
          >
            <AlertTriangle className="w-4 h-4" /> Simulate Off-Road Forest Deviation
          </button>
        </div>
      </div>

      {telemetry.alert && (
        <div className="bg-red-950/50 border border-red-500/50 text-red-200 px-4 py-3 rounded-xl text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
          <span>{telemetry.alert}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div ref={mapRef} className="w-full h-[430px]" />
        </div>

        <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 text-xs">
          <h3 className="font-bold text-sm text-slate-200 flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-cyan-400" /> Live GPS Telemetry Feed
          </h3>
          <div className="bg-slate-950 border border-slate-800 p-3.5 rounded-lg space-y-2">
            <div className="flex justify-between"><span className="text-slate-400">Vehicle:</span><b>{telemetry.vehicle}</b></div>
            <div className="flex justify-between"><span className="text-slate-400">e-Transit Pass:</span><span className="font-mono text-emerald-400">{telemetry.passId}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Speed:</span><b>{telemetry.speed}</b></div>
            <div><span className="text-slate-400 block">Status:</span><span className={mode === "deviation" ? "text-red-400 font-bold" : "text-emerald-400 font-semibold"}>{telemetry.corridor}</span></div>
          </div>

          <div className="space-y-2">
            <div className="font-semibold text-slate-400 uppercase">Monitored Odisha Gates</div>
            {CHECKPOINTS.map((cp) => (
              <div key={cp.name} className="bg-slate-950 px-3 py-2 rounded border border-slate-800 flex justify-between">
                <span>{cp.name}</span>
                <span className={cp.status.includes("High") ? "text-red-400 font-bold" : "text-cyan-400"}>{cp.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
