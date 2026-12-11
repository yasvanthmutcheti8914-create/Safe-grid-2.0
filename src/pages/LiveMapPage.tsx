import React, { useEffect, useRef } from 'react';
import { useData } from '../context/DataContext';
import { MapPin, Info, Video, Shield } from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Configure custom marker icon for Leaflet
const createCameraIcon = () => {
  return L.divIcon({
    className: 'custom-camera-marker',
    html: `
      <div style="background-color: #12241C; border: 2px solid #34D399; border-radius: 50%; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px rgba(0,0,0,0.6);">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#34D399" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/>
          <circle cx="12" cy="13" r="3"/>
        </svg>
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -18],
  });
};

export const LiveMapPage: React.FC = () => {
  const { cameras, incidents } = useData();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      // Initialize map centered at Bangalore demo station coordinates
      const map = L.map(mapContainerRef.current, {
        center: [12.9716, 77.5946],
        zoom: 15,
        zoomControl: true,
      });

      // Add OpenStreetMap tiles
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;

    // Clear existing markers
    map.eachLayer((layer) => {
      if (layer instanceof L.Marker) {
        map.removeLayer(layer);
      }
    });

    // Add Camera Station Markers
    cameras.forEach((cam) => {
      const marker = L.marker([cam.latitude, cam.longitude], {
        icon: createCameraIcon(),
      }).addTo(map);

      const incidentCount = incidents.filter(i => i.camera_id === cam.id).length;

      marker.bindPopup(`
        <div style="font-family: sans-serif; font-size: 12px; color: #0B1712; padding: 4px;">
          <strong style="color: #064E3B; font-size: 13px;">${cam.id}: ${cam.name}</strong><br/>
          <span style="color: #4B5563;">${cam.location_label}</span><br/>
          <div style="margin-top: 6px; padding: 4px; background: #ECFDF5; border: 1px solid #A7F3D0; border-radius: 4px;">
            <strong>DEMO DATA:</strong> Lat ${cam.latitude}, Lng ${cam.longitude}<br/>
            <em>The pin denotes camera location, NOT an individual's exact position.</em>
          </div>
          <div style="margin-top: 6px; font-weight: bold; color: #1E3A8A;">
            Incidents flagged at camera: ${incidentCount}
          </div>
        </div>
      `);
    });

    return () => {
      // Map cleanup handled on component unmount
    };
  }, [cameras, incidents]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#ECFDF5] flex items-center gap-2">
          Surveillance Camera Stations GIS Map
        </h1>
        <p className="text-xs text-[#9CA3AF] mt-1">
          Geographic monitoring of optical video sensors and registered platform feeds.
        </p>
      </div>

      {/* Honesty & Limitations Notice */}
      <div className="bg-[#12241C] border border-[#1F3A2E] rounded-lg p-3.5 text-xs text-[#ECFDF5] flex items-start gap-3">
        <Info className="w-4 h-4 text-[#34D399] flex-shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-[#34D399]">MAP DATA ACCURACY NOTICE:</span>
          <span className="text-[#ECFDF5]/90 ml-1">
            Sample coordinates clearly labelled &ldquo;demo data&rdquo;. Pins represent the physical mounted camera station location, NOT the person&rsquo;s exact coordinates.
          </span>
        </div>
      </div>

      {/* Map Card */}
      <div className="bg-[#12241C] border border-[#1F3A2E] rounded-lg p-3 overflow-hidden shadow-lg">
        <div
          ref={mapContainerRef}
          className="w-full h-[550px] rounded-md z-10"
        />
      </div>
    </div>
  );
};
